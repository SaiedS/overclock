// ===== Application =====
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEFAULT_CFG = { salaires: [{ from: '2024-01-01', brut: 36000 }], primeJour: 10, primeMult: 2, cpMois: 2.5, vendredi: 2, demiVendredi: 1, entree: '2024-01-01', seuil25: 8, heuresMois: 151.67, signature: '', moi: L.LANG === 'en' ? 'Me' : 'Moi', cpDepart: 0, tauxCotis: 22, exoHS: 11.31, transport: 0, pasTaux: 0, nom: '', prenom: '', entreprise: '', remiseA: '', abos: [] };
  const S = { entries: {}, conges: {}, planning: {}, bulletins: {}, primes: {}, ndf: {}, docs: {}, pointage: {}, cfg: null, loaded: {}, mode: 'init' };
  const ui = { view: 'home', month: L.monthOf(L.todayISO()), filter: 'all', listMonth: '', recapTab: 'mois', calMonth: L.monthOf(L.todayISO()), globalPer: 'all' };
  try { const u = JSON.parse(sessionStorage.getItem('overclock-ui') || 'null'); if (u) Object.assign(ui, u, { month: ui.month, calMonth: ui.calMonth }); } catch (e) { }
  const saveUI = () => { try { sessionStorage.setItem('overclock-ui', JSON.stringify({ view: ui.view, filter: ui.filter, recapTab: ui.recapTab })); } catch (e) { } };

  const cfg = () => Object.assign({}, DEFAULT_CFG, S.cfg || {});
  // Taux de majoration des heures sup selon la convention (ou l'accord) choisi
  const rate1 = () => L.rules(cfg()).taux1, rate2 = () => L.rules(cfg()).taux2, rl = n => 'à ' + (n === 1 ? rate1() : rate2()) + ' %';
  const arr = o => Object.entries(o).map(([id, v]) => Object.assign({ id }, v));
  const data = () => ({ entries: arr(S.entries).map(e => { const p = L.payOf(e, cfg()); return p === e.paie ? e : Object.assign({}, e, { paie: p }); }), conges: arr(S.conges), planning: arr(S.planning), primes: arr(S.primes || {}), bulletins: S.bulletins, cfg: cfg() });
  const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- Stockage local (localStorage) ----------
  const KEY = 'overclock-data';
  let saveT = 0;
  function persist() { if (typeof syncDirty === 'function') syncDirty(); if (typeof pushAfter === 'function') pushAfter(); clearTimeout(saveT); saveT = setTimeout(() => { try { rawSave(JSON.stringify({ entries: S.entries, conges: S.conges, planning: S.planning, bulletins: S.bulletins, primes: S.primes, ndf: S.ndf, docs: S.docs, pointage: S.pointage, cfg: S.cfg })); } catch (e) { toast('Stockage du navigateur plein : exporte et nettoie tes données', true); } }, 150); }
  // ---------- Assainissement des données externes (fichier importé, serveur, stockage local) ----------
  // Copie profonde sans clés dangereuses (__proto__, constructor, prototype), profondeur et tailles bornées,
  // identifiants limités à des caractères sûrs. Rien n'est jamais évalué : les données restent des données.
  const COLS = ['entries', 'conges', 'planning', 'bulletins', 'primes', 'ndf', 'docs', 'pointage'];
  const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const ID_RX = /^[A-Za-z0-9_.:-]{1,80}$/;
  // Format attendu de certains champs, selon leur nom : une valeur qui ne respecte pas le format est vidée
  const FMT = { date: /^\d{4}-\d{2}-\d{2}$/, month: /^\d{4}-\d{2}$/, time: /^\d{1,2}:\d{2}$/, code: /^[\p{L}\w -]{0,40}$/u };
  const FIELD = { date: 'date', from: 'date', to: 'date', entree: 'date', naissance: 'date', remise: 'date', mois: 'month', paie: 'month', t: 'time', type: 'code', kind: 'code', cat: 'code', statut: 'code', k: 'code', demi: 'code', hs: 'code', autorise: 'code', convention: 'code', cle: 'code', theme: 'code' };
  function clean(v, depth, key) {
    if (depth > 8) return undefined;
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'string') {
      const f = FIELD[key]; if (f && v !== '' && !FMT[f].test(v)) return '';
      return v.length > 2000000 ? v.slice(0, 2000000) : v;
    }
    if (Array.isArray(v)) {
      if (key === 'plages') return v.slice(0, 50).filter(Array.isArray).map(pl => pl.slice(0, 2).map(x => typeof x === 'string' && (x === '' || FMT.time.test(x)) ? x : ''));
      return v.slice(0, 5000).map(x => clean(x, depth + 1, key)).filter(x => x !== undefined);
    }
    if (typeof v === 'object') {
      const o = {}; let n = 0;
      for (const k of Object.keys(v)) { if (BAD_KEYS.has(k) || k.length > 100 || ++n > 20000) continue; const x = clean(v[k], depth + 1, k); if (x !== undefined) o[k] = x; }
      return o;
    }
    return undefined;
  }
  const REQ = { entries: ['date', 'type'], conges: ['from'], planning: ['from', 'to'], ndf: ['mois'] };
  function cleanCol(col, obj) {
    const out = {};
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
    for (const [id, v] of Object.entries(obj)) {
      if (!ID_RX.test(id) || !v || typeof v !== 'object' || Array.isArray(v)) continue;
      if (col === 'pointage' && !/^\d{4}-\d{2}-\d{2}$/.test(id)) continue;
      const c = clean(v, 1); if (!c) continue;
      const need = REQ[col]; if (need && need.some(k => !c[k])) continue; // enregistrement inutilisable : ignoré
      if ((col === 'planning' || col === 'conges') && c.to && (c.to < c.from || (Date.parse(c.to) - Date.parse(c.from)) / 864e5 > 400)) continue;
      out[id] = c;
    }
    return out;
  }
  function cleanData(d) {
    const o = {};
    if (!d || typeof d !== 'object' || Array.isArray(d)) return o;
    for (const c of COLS) if (c in d) o[c] = cleanCol(c, d[c]);
    const cfgIn = d.cfg || d.config;
    if (cfgIn && typeof cfgIn === 'object' && !Array.isArray(cfgIn)) o.cfg = clean(cfgIn, 1);
    return o;
  }
  function loadLocal(raw) { try { const c = JSON.parse((raw !== undefined ? raw : localStorage.getItem(KEY)) || 'null'); if (c) { Object.assign(S, cleanData(c)); return true; } } catch (e) { } return false; }
  function setStatus(txt, kind) { const el = $('#status'); el.textContent = txt; el.dataset.kind = kind || ''; }
  async function write(col, id, obj) {
    if (obj && typeof obj === 'object' && 'id' in obj) { obj = Object.assign({}, obj); delete obj.id; }
    if (obj && typeof obj === 'object') obj = clean(obj, 1); // même contrôle que pour les données importées
    if (col !== 'config' && !ID_RX.test(String(id))) return false;
    if (col === 'config') S.cfg = obj; else if (obj === null) delete S[col][id]; else S[col][id] = obj;
    persist(); if (!$('#sheet').open) render(); else pendingRender = true;
    return true;
  }
  let rq = 0; function scheduleRender() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; if (!$('#sheet').open) render(); else pendingRender = true; }); }
  let pendingRender = false;
  let CAD = null; // affichage « Cadran » (cadran.js), branché au démarrage

  // ---------- Toast ----------
  let tt; function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => t.className = '', 2600); }

  // ---------- Calculs dérivés ----------
  function derived() {
    const d = data();
    const maj = L.majorations(d.entries, d.cfg);
    const dayMap = L.planningDays(d.planning);
    const prime = L.primeByMonth(dayMap, d.cfg);
    return { d, maj, dayMap, prime };
  }
  // Primes exceptionnelles d'un mois de paie : celles saisies, sinon celles du bulletin
  function primesOf(m) { return arr(S.primes || {}).filter(p => p.paie === m); }
  function autresFor(m) { const l = primesOf(m); if (l.length) return l.reduce((s, p) => s + (+p.montant || 0), 0); const b = S.bulletins[m]; return b ? +b.autres || 0 : 0; }
  function netFor(m, d, prime) {
    const rec = L.monthRecap(m, d), b = S.bulletins[m];
    const est = L.netMonth(d.cfg, m, rec.montantHS, prime.prime[m] || 0, autresFor(m) + rec.montantDim);
    const reel = b && b.netPaye !== undefined && b.netPaye !== '' ? +b.netPaye : null;
    return { rec, est, b, reel };
  }
  const typeLabel = { hs: 'Heure sup', astreinte: 'Astreinte' };
  const kindLabel = { cp: 'Congé payé', special: 'Congé spécial', autre: 'Absence' };

  // ---------- Rendu ----------
  function render() {
    pendingRender = false;
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === ui.view));
    const v = $('#view');
    const empty = !Object.keys(S.entries).length && !Object.keys(S.conges).length && !Object.keys(S.planning).length;
    if (S.mode === 'init' && empty) { v.innerHTML = '<div class="loading">Chargement…</div>'; return; }
    const kv = CAD && CAD.view();
    const R = kv || { home: vHome, list: vList, recap: vRecap, stats: vStats, frais: vFrais, docs: vDocs, cal: vCal, settings: vSettings }[ui.view] || vHome;
    pendingCharts = [];
    v.innerHTML = R(); bindView();
    if (ui.view === 'stats') { drawCharts(); chartRO.disconnect(); chartRO.observe(v); }
    if (ui.view === 'recap' && ui.recapTab === 'mois') loadExcel().catch(() => { });
  }

  function monthNav(id, m) {
    return '<div class="mnav"><button data-act="mprev" data-k="' + esc(id) + '" aria-label="Mois précédent">‹</button><span>' + esc(L.monthLabel(m)) + '</span><button data-act="mnext" data-k="' + esc(id) + '" aria-label="Mois suivant">›</button></div>';
  }
  function stat(label, value, sub, cls) { return '<div class="stat ' + (cls || '') + '"><div class="sl">' + esc(label) + '</div><div class="sv">' + esc(value) + '</div>' + (sub ? '<div class="ss">' + esc(sub) + '</div>' : '') + '</div>'; }

  function vHome() {
    const { d, prime, dayMap } = derived();
    const m = ui.month, rec = L.monthRecap(m, d), c = d.cfg;
    const today = L.todayISO();
    const cp = L.cpLedger(d.conges, c, L.monthOf(today), true);
    const curP = L.periodOf(L.monthOf(today));
    const pN1 = cp.per[curP - 1] || { acq: 0, pris: 0, solde: 0 }, pN = cp.per[curP] || { acq: 0, pris: 0, solde: 0 };
    let older = 0; for (const k in cp.per) if (+k < curP - 1) older += cp.per[k].solde;
    const bul = S.bulletins[m];
    const pr = prime.prime[m] || 0;
    // astreinte du jour
    const holder = dayMap[today];
    let astTxt = '', astSub = '';
    if (holder === c.moi) { let e = today; while (dayMap[L.addDays(e, 1)] === c.moi) e = L.addDays(e, 1); astTxt = 'C\'est toi'; astSub = 'jusqu\'au ' + L.JOURS[L.dow(e)] + ' ' + L.dayMonth(e); }
    else { astTxt = holder ? holder : 'Personne'; let n = null; for (let i = 1; i < 120; i++) { const x = L.addDays(today, i); if (dayMap[x] === c.moi) { n = x; break; } } astSub = n ? 'Ton prochain tour : ' + L.JOURS[L.dow(n)] + ' ' + L.dayMonth(n) : 'Aucun tour prévu'; }
    const recent = d.entries.concat(d.conges.map(x => Object.assign({ type: 'conge', date: x.from }, x))).sort((a, b) => (b.date + (b.id || '')) < (a.date + (a.id || '')) ? -1 : 1).slice(0, 6);
    return remindersHTML() + ptCard() + monthNav('month', m) +
      '<section class="card hero"><div class="hl">Heures majorées · paie de ' + esc(L.monthLabel(m)) + '</div>' +
      '<div class="grid2">' + stat(rl(1), L.fmtH(rec.h25), L.fmtEur(rec.h25 * rec.eur25)) + stat(rl(2), L.fmtH(rec.h50), L.fmtEur(rec.h50 * rec.eur50)) + '</div>' + dimLine(rec) +
      '<div class="hrow"><span>Dont heures sup ' + esc(L.fmtH(rec.hHS)) + ' · astreinte ' + esc(L.fmtH(rec.hAst)) + '</span></div>' +
      (bul ? '<div class="hrow muted">Bulletin : ' + esc(L.fmtH(bul.hs25 || 0)) + ' ' + rl(1) + ' · ' + esc(L.fmtH(bul.hs50 || 0)) + ' ' + rl(2) + '</div>' : '') + '</section>' +
      '<div class="grid2">' +
      stat('Prime d\'astreinte', L.fmtEur(pr), (prime.days[m] || 0) + ' j de téléphone' + (bul ? ' · payé ' + L.fmtEur(bul.prime || 0) : ' · estimée')) +
      (() => { const n = L.netMonth(c, m, rec.montantHS, pr, autresFor(m) + rec.montantDim); const reel = bul && bul.netPaye !== undefined && bul.netPaye !== '' ? +bul.netPaye : null; return reel != null ? stat('Net payé', L.fmtEur(reel), 'bulletin · estimé ' + L.fmtEur(n.netPaye), 'acc') : stat('Net estimé', L.fmtEur(n.netPaye), 'brut ' + L.fmtEur(n.brut) + ' · après impôt', 'acc'); })() +
      '</div>' +
      (() => { const dr = arr(S.ndf || {}).filter(n => n.statut !== 'remise'), miss = dr.reduce((s, n) => s + noteMissing(n), 0), due = abosDus(); if (!dr.length && !due.length) return ''; return '<section class="card sug"><div class="ct">Notes de frais</div><div class="hrow">' + (dr.length ? dr.length + ' note' + (dr.length > 1 ? 's' : '') + ' à remettre' + (miss ? ', ' + miss + ' facture' + (miss > 1 ? 's' : '') + ' manquante' + (miss > 1 ? 's' : '') : '') + '. ' : '') + due.map(x => esc(x.label) + ' du ' + esc(dFr(x.date)) + ' à ajouter.').join(' ') + '</div><div class="btns" style="margin-top:8px"><button class="btn sm" data-act="goFrais">Ouvrir les frais</button></div></section>'; })() +
      (primesOf(m).length ? '<section class="card"><div class="ct">Primes exceptionnelles</div>' + primesOf(m).map(rowHTML).join('') + '</section>' : '') +
      '<section class="card"><div class="ct">Congés payés</div><div class="grid3">' +
      stat('Solde total', L.fmtJ(cp.total), cp.avenir ? 'après ' + L.fmtJ(cp.avenir) + ' posés à venir' : 'au ' + L.dayMonth(today), 'acc') +
      stat('N-1 à poser', L.fmtJ(pN1.solde + older), 'avant le 31/05/' + (curP + 1)) +
      stat('N en cours', L.fmtJ(pN.solde), 'acquis ' + L.fmtJ(pN.acq)) +
      '</div></section>' +
      '<section class="card ast ' + (holder === c.moi ? 'me' : '') + '"><div class="ct">Téléphone d\'astreinte aujourd\'hui</div><div class="big">' + esc(astTxt) + '</div><div class="muted">' + esc(astSub) + '</div></section>' +
      '<section class="card"><div class="ct">Dernières saisies</div>' + (recent.length ? recent.map(rowHTML).join('') : '<p class="muted">Rien pour l\'instant.</p>') + '</section>';
  }

  // Majoration des dimanches et jours fériés, en plus de celle des heures sup
  const dimLine = r => r.montantDim ? '<div class="hrow pos">' + esc('Dimanches et fériés : ' + L.fmtH(r.hDim) + ', majoration en plus ' + L.fmtEur(r.montantDim)) + '</div>' : '';
  function rowHTML(e) {
    if (e.type === 'prime' || (e.montant !== undefined && e.paie && !e.date)) {
      return '<button class="row" data-edit="primes" data-id="' + esc(e.id) + '"><span class="tag t-pr">Prime</span><span class="rm"><b>' + esc(e.label || 'Prime exceptionnelle') + '</b><small>Paie de ' + esc(L.monthLabel(e.paie)) + (e.note ? ' · ' + esc(e.note) : '') + '</small></span><span class="rv">' + esc(L.fmtEur(+e.montant || 0)) + '<small>brut</small></span></button>';
    }
    if (e.type === 'conge') {
      const c = cfg(); const days = L.congeDays(e, c); const v = e.kind === 'cp' ? days.reduce((s, x) => s + x.val, 0) : days.reduce((s, x) => s + x.raw, 0);
      return '<button class="row" data-edit="conges" data-id="' + esc(e.id) + '"><span class="tag t-cg">' + esc(kindLabel[e.kind] || 'Congé') + '</span><span class="rm"><b>' + esc(L.dayMonth(e.from)) + (e.to && e.to !== e.from ? ' → ' + esc(L.dayMonth(e.to)) : '') + (e.demi ? ' (½ ' + (e.demi === 'matin' ? 'matin' : 'après-midi') + ')' : '') + '</b><small>' + esc(e.note || '') + (e.kind !== 'autre' ? (e.demande && S.docs[e.demande] ? (e.note ? ' · ' : '') + '<span class="ok">demande ✓</span>' : (e.note ? ' · ' : '') + '<span class="warn">demande à joindre</span>') : '') + '</small></span><span class="rv">' + esc(L.fmtJ(v)) + '</span></button>';
    }
    const pl = (e.plages || []).filter(p => p[0]).map(L.fmtPlage).join(' / ');
    const desc = e.type === 'astreinte' ? [e.client, e.desc].filter(Boolean).join(' · ') : e.desc;
    const sp = L.dimRules(cfg()).dim ? L.joursSpeciaux(e) : [];
    return '<button class="row" data-edit="entries" data-id="' + esc(e.id) + '"><span class="tag t-' + esc(e.type) + '">' + esc(typeLabel[e.type]) + '</span><span class="rm"><b>' + esc(L.dayMonth(e.date) + '/' + e.date.slice(2, 4)) + (pl ? ' · ' + esc(pl) : '') + '</b><small>' + esc(desc || '') + '</small></span><span class="rv">' + esc(L.fmtMin(e.duree || 0)) + (e.type === 'astreinte' && e.effMin != null ? '<small>eff. ' + esc(L.fmtMin(e.effMin)) + '</small>' : '') + (sp.length ? '<small class="pos">' + esc(sp.some(x => L.ferie(x.date)) ? 'férié, majoré en +' : 'dimanche, majoré en +') + '</small>' : '') + (e.type === 'hs' && e.autorise === 'non' ? '<small class="neg">non autorisée</small>' : e.type === 'hs' && e.autorise === '' ? '<small class="muted">à valider</small>' : '') + (L.payOf(e, cfg()) !== L.monthOf(e.date) ? '<small class="muted">' + esc('paie de ' + moisT(L.payOf(e, cfg()))) + '</small>' : '') + '</span></button>';
  }

  function vList() {
    const d = data();
    let items = [];
    if (ui.filter === 'all' || ui.filter === 'hs' || ui.filter === 'astreinte') items = items.concat(d.entries.filter(e => ui.filter === 'all' || e.type === ui.filter));
    if (ui.filter === 'all' || ui.filter === 'conge') items = items.concat(d.conges.map(x => Object.assign({ type: 'conge', date: x.from }, x)));
    if (ui.filter === 'all' || ui.filter === 'prime') items = items.concat(d.primes.map(x => Object.assign({ type: 'prime', date: x.paie + '-28' }, x)));
    if (ui.listMonth) items = items.filter(e => (e.type === 'conge' ? L.monthOf(e.date) : (e.paie || L.monthOf(e.date))) === ui.listMonth);
    items.sort((a, b) => (b.date + ((b.plages || [])[0] || [''])[0]) < (a.date + ((a.plages || [])[0] || [''])[0]) ? -1 : 1);
    const months = [...new Set(d.entries.map(e => e.paie).concat(d.conges.map(c => L.monthOf(c.from))).concat(d.primes.map(p => p.paie)))].filter(Boolean).sort().reverse();
    const chip = (k, l) => '<button class="chip ' + (ui.filter === k ? 'on' : '') + '" data-act="filter" data-k="' + esc(k) + '">' + l + '</button>';
    let html = '<div class="chips">' + chip('all', 'Tout') + chip('hs', 'Heures sup') + chip('astreinte', 'Astreintes') + chip('conge', 'Congés') + chip('prime', 'Primes') + '</div>' +
      '<label class="sel">Mois de paie <select data-act="listMonth"><option value="">Tous</option>' + months.map(m => '<option value="' + esc(m) + '"' + (m === ui.listMonth ? ' selected' : '') + '>' + esc(L.monthLabel(m)) + '</option>').join('') + '</select></label>';
    if (ui.filter === 'astreinte') html += '<button class="btn sm" data-act="paste" style="margin:4px 0">Coller des interventions depuis un tableur</button>';
    html += '<div class="muted small">' + items.length + ' ligne' + (items.length > 1 ? 's' : '') + '</div>';
    let cur = '';
    for (const e of items) { const m = L.monthOf(e.date); if (m !== cur) { cur = m; html += '<h3 class="mh">' + esc(L.monthLabel(m)) + '</h3>'; } html += rowHTML(e); }
    return html;
  }

  function vRecap() {
    const seg = '<div class="seg"><button data-act="rtab" data-k="mois" class="' + (ui.recapTab === 'mois' ? 'on' : '') + '">Par mois</button><button data-act="rtab" data-k="global" class="' + (ui.recapTab === 'global' ? 'on' : '') + '">Global</button><button data-act="rtab" data-k="temps" class="' + (ui.recapTab === 'temps' ? 'on' : '') + '">Temps de travail</button></div>';
    return seg + (ui.recapTab === 'global' ? vGlobal() : ui.recapTab === 'temps' ? vTemps() : vMonth());
  }
  function vMonth() {
    const { d, prime } = derived(); const m = ui.month, rec = L.monthRecap(m, d), c = d.cfg;
    const cpM = L.cpLedger(d.conges, c, m);
    const bul = S.bulletins[m];
    const pr = prime.prime[m] || 0;
    let html = monthNav('month', m) + cloCard(m);
    { const hs = arr(S.entries).filter(e => e.type === 'hs' && L.payOf(e, cfg()) === m), no = hs.filter(e => e.autorise === 'non').reduce((s2, e) => s2 + (+e.duree || 0), 0), tbc = hs.filter(e => e.autorise === '').reduce((s2, e) => s2 + (+e.duree || 0), 0);
      if (no || tbc) html += '<section class="card rmd"><div>' + (no ? '⚠ ' + esc(L.fmtMin(no)) + ' d\'heures sup non autorisées par ton employeur : elles risquent de ne pas être payées. ' : '') + (tbc ? esc(L.fmtMin(tbc)) + ' d\'heures sup encore à faire valider.' : '') + '</div></section>'; }
    html += '<section class="card"><div class="grid3">' + stat(rl(1), L.fmtH(rec.h25), L.fmtEur(rec.h25 * rec.eur25)) + stat(rl(2), L.fmtH(rec.h50), L.fmtEur(rec.h50 * rec.eur50)) + stat('Prime astreinte', L.fmtEur(pr), (prime.days[m] || 0) + ' j') + '</div>' +
      '<div class="hrow muted">Taux horaire ' + esc(rec.taux.toLocaleString(L.LOC)) + ' € · HS ' + rate1() + ' % ' + esc(rec.eur25.toLocaleString(L.LOC)) + ' € · HS ' + rate2() + ' % ' + esc(rec.eur50.toLocaleString(L.LOC)) + ' €</div>' +
      dimLine(rec) + '<div class="hrow"><b>Total variable estimé : ' + esc(L.fmtEur(rec.montantHS + rec.montantDim + pr)) + '</b></div></section>';
    // salaire du mois
    {
      const n = L.netMonth(c, m, rec.montantHS, pr, autresFor(m) + rec.montantDim);
      const bv = k => bul && bul[k] !== undefined && bul[k] !== '' ? +bul[k] : null;
      const line = (lab, v, bvv, cls) => '<tr class="' + (cls || '') + '"><td>' + lab + '</td><td>' + esc(L.fmtEur(v)) + '</td><td>' + (bvv == null ? '—' : esc(L.fmtEur(bvv))) + '</td></tr>';
      const bd = bulDoc(m);
      html += '<section class="card"><div class="ct">Salaire du mois</div>' + (bd ? '<div class="btns" style="margin:0 0 8px"><button class="btn sm pri" data-view="' + esc(bd.id) + '">Voir le bulletin (PDF)</button><button class="btn sm" data-act="bulDl" data-k="' + esc(bd.id) + '">Télécharger</button></div>' : '') + '<table class="cmp"><thead><tr><th></th><th>Estimé</th><th>Bulletin</th></tr></thead><tbody>' +
        line('Salaire de base', n.base, bv('base')) + line('Heures sup', rec.montantHS, null) + (rec.montantDim ? line('Majoration dimanche / férié', rec.montantDim, null) : '') + line('Prime d\'astreinte', pr, bv('prime')) + (() => { const pl = primesOf(m); if (pl.length) return pl.map((p, i) => line(esc(p.label || 'Prime exceptionnelle'), +p.montant || 0, i === pl.length - 1 && bul ? +bul.autres || 0 : null)).join(''); return bul && +bul.autres ? line(esc(bul.autresLabel || 'Autres primes'), +bul.autres, +bul.autres) : ''; })() +
        line('<b>Brut</b>', n.brut, bv('brut'), 'tot') + line('Cotisations salariales', -n.cotis, null) + line('Remboursement transport', n.transport, null) + (n.mutuelle ? line('Mutuelle (part salariale)', -n.mutuelle, null) : '') +
        line('<b>Net avant impôt</b>', n.netAvant, bv('netAvant'), 'tot') + line('Impôt à la source (' + esc(String(c.pasTaux).replace('.', ',')) + ' %)', -n.pas, bv('pas') == null ? null : -bv('pas')) + (bv('retenues') ? line('Autres retenues', 0, -bv('retenues')) : '') +
        line('<b>Net payé</b>', n.netPaye, bv('netPaye'), 'tot big') + '</tbody></table>' +
        '<div class="muted small">Estimation (cotisations ≈ ' + esc(String(c.tauxCotis).replace('.', ',')) + ' % du brut, avec la réduction de cotisations sur les heures sup). Les congés et absences du mois peuvent la décaler de quelques dizaines d\'euros.' + (bul && (bul.base || bul.brut) ? '' : '') + '</div></section>';
    }
    // bulletin
    const cmp = (lab, a, b, f) => { const diff = b == null ? null : a - b; return '<tr><td>' + lab + '</td><td>' + esc(f(a)) + '</td><td>' + (b == null ? '—' : esc(f(b))) + '</td><td class="' + (diff ? (Math.abs(diff) > 1e-6 ? 'ko' : '') : 'okc') + '">' + (diff == null ? '' : Math.abs(diff) < 1e-6 ? '✓' : esc((diff > 0 ? '+' : '') + f(diff))) + '</td></tr>'; };
    const cpNow = cpM.total;
    html += '<section class="card"><div class="ct">Calculé vs bulletin <button class="link" data-act="editBul" data-k="' + esc(m) + '">' + (bul ? 'Modifier' : 'Saisir le bulletin') + '</button></div>' +
      '<table class="cmp"><thead><tr><th></th><th>Calculé</th><th>Bulletin</th><th>Écart</th></tr></thead><tbody>' +
      cmp('HS ' + rate1() + ' %', rec.h25, bul ? +bul.hs25 || 0 : null, L.fmtH) + cmp('HS ' + rate2() + ' %', rec.h50, bul ? +bul.hs50 || 0 : null, L.fmtH) + cmp('Prime astreinte', pr, bul ? +bul.prime || 0 : null, L.fmtEur) + cmp('Solde congés', cpNow, bul && bul.cpSolde != null && bul.cpSolde !== '' ? +bul.cpSolde : null, L.fmtJ) +
      '</tbody></table>' + (bul ? '<div class="muted small">Brut du bulletin : ' + esc(L.fmtEur(+bul.brut || 0)) + (bul.autres ? ' · ' + esc(bul.autresLabel || 'Autres primes') + ' : ' + esc(L.fmtEur(+bul.autres)) : '') + '</div>' : '<div class="muted small">Le bulletin de ce mois arrive en général au début du mois suivant.</div>') + '</section>';
    // semaines
    html += '<section class="card"><div class="ct">Détail par semaine</div>';
    if (!rec.weeks.length) html += '<p class="muted">Aucune heure sur ce mois de paie.</p>';
    for (const w of rec.weeks) {
      html += '<div class="wk"><div class="wh"><span>Semaine du ' + esc(L.dayMonth(w.week)) + '</span><span>' + esc(L.fmtH(w.h25 + w.h50)) + ' · <i>' + esc(L.fmtH(w.h25)) + ' ' + rl(1) + (w.h50 ? ' + ' + esc(L.fmtH(w.h50)) + ' ' + rl(2) : '') + '</i></span></div>' + (w.d1 + w.d2 ? '<p class="small pos" style="margin:2px 0 4px">' + esc('dont ' + L.fmtH(w.d1 + w.d2) + ' un dimanche ou un jour férié, majoré en plus') + '</p>' : '') + w.items.map(rowHTML).join('') + '</div>';
    }
    html += '</section>';
    const cpm = cpM.byMonth[m] || 0, spm = cpM.specialByMonth[m] || 0;
    if (cpm || spm) html += '<section class="card"><div class="ct">Congés du mois</div><div class="hrow">' + esc(L.fmtJ(cpm)) + ' de congés payés décomptés' + (spm ? ' · ' + esc(L.fmtJ(spm)) + ' de congé spécial' : '') + '</div></section>';
    const txt = L.mailText(rec, c);
    html += '<section class="card"><div class="ct">Exporter ce mois</div><div class="btns"><button class="btn pri" data-act="expM" data-k="xlsx">Excel</button><button class="btn" data-act="expM" data-k="csv">CSV</button><button class="btn" data-act="expM" data-k="json">JSON</button></div><small class="muted">Excel : récap et salaire, détail des heures, congés et jours d\'astreinte, chacun sur son onglet.</small></section>';
    html += '<section class="card"><div class="ct">Mail récapitulatif <button class="btn sm" data-act="copyMail">Copier le mail</button></div><pre id="mailtxt">' + esc(txt) + '</pre></section>';
    return html;
  }
  function vGlobal() {
    const { d, prime } = derived(); const c = d.cfg;
    const months = periodMonths(d);
    const extra = Object.keys(S.bulletins).concat(d.entries.map(e => e.paie)).filter(m => m && !months.includes(m)); months.push(...new Set(extra)); months.sort();
    const pers = [...new Set(months.map(L.periodOf))];
    const sel = ui.globalPer;
    const shown = months.filter(m => sel === 'all' || L.periodOf(m) === +sel).reverse();
    const cpAll = L.cpLedger(d.conges, c, L.monthOf(L.todayISO()), true);
    let T = { h25: 0, h50: 0, eur: 0, pc: 0, pp: 0, b25: 0, b50: 0, cp: 0, ne: 0, nr: 0 };
    let rows = '';
    for (const m of shown) {
      const r = L.monthRecap(m, d), b = S.bulletins[m], pc = prime.prime[m] || 0;
      const nn = L.netMonth(c, m, r.montantHS, pc, autresFor(m) + r.montantDim), nreel = b && b.netPaye !== undefined && b.netPaye !== '' ? +b.netPaye : null;
      T.ne += nn.netPaye; T.nr += nreel != null ? nreel : 0;
      T.h25 += r.h25; T.h50 += r.h50; T.eur += r.montantHS + r.montantDim; T.dh = (T.dh || 0) + r.hDim; T.de = (T.de || 0) + r.montantDim; T.pc += pc; T.pp += b ? +b.prime || 0 : 0; T.b25 += b ? +b.hs25 || 0 : 0; T.b50 += b ? +b.hs50 || 0 : 0; T.cp += cpAll.byMonth[m] || 0;
      rows += '<tr data-act="gomonth" data-k="' + esc(m) + '"><td>' + esc(L.MOIS_C[+m.slice(5) - 1] + ' ' + m.slice(2, 4)) + '</td><td>' + esc(L.fmtH(r.h25)) + (b ? '<small>' + esc(L.fmtH(+b.hs25 || 0)) + '</small>' : '') + '</td><td>' + esc(L.fmtH(r.h50)) + (b ? '<small>' + esc(L.fmtH(+b.hs50 || 0)) + '</small>' : '') + '</td><td>' + esc(L.fmtEur(r.montantHS + r.montantDim)) + (r.montantDim ? '<small>' + esc('dim. ' + L.fmtEur(r.montantDim)) + '</small>' : '') + '</td><td>' + esc(L.fmtEur(pc)) + (b ? '<small>' + esc(L.fmtEur(+b.prime || 0)) + '</small>' : '') + '</td><td>' + esc(L.fmtEur(nn.netPaye)) + (nreel != null ? '<small>' + esc(L.fmtEur(nreel)) + '</small>' : '') + '</td><td>' + esc(L.fmtJ(cpAll.byMonth[m] || 0)) + '</td></tr>';
    }
    const opts = '<option value="all">Depuis l\'embauche</option>' + pers.map(p => '<option value="' + esc(p) + '"' + (String(p) === String(sel) ? ' selected' : '') + '>' + esc(L.periodLabel(p)) + '</option>').join('');
    let html = '<label class="sel">Période <select data-act="globalPer">' + opts + '</select></label>';
    { const Rc = L.rules(cfg()), yy = L.todayISO().slice(0, 4), uu = L.hsYear(arr(S.entries), yy); if (uu > Rc.contingent * 0.8) html += '<section class="card rmd"><div>' + esc((uu > Rc.contingent ? '⚠ Contingent annuel dépassé : ' : 'Contingent annuel bientôt atteint : ') + L.fmtH(uu) + ' / ' + Rc.contingent + ' h en ' + yy + '.') + (uu > Rc.contingent ? ' ' + esc('Au-delà, chaque heure sup ouvre droit à une contrepartie obligatoire en repos.') : '') + '</div></section>'; }
    html += '<div class="grid2">' + stat('Heures majorées (saisies)', L.fmtH(T.h25 + T.h50), L.fmtH(T.h25) + ' ' + rl(1) + ' · ' + L.fmtH(T.h50) + ' ' + rl(2)) + stat('Heures payées (bulletins)', L.fmtH(T.b25 + T.b50), L.fmtH(T.b25) + ' ' + rl(1) + ' · ' + L.fmtH(T.b50) + ' ' + rl(2)) +
      stat('Prime astreinte payée', L.fmtEur(T.pp), 'calculée ' + L.fmtEur(T.pc)) + stat('Net payé (bulletins)', L.fmtEur(T.nr), 'estimé ' + L.fmtEur(T.ne)) + (T.dh ? stat('Dimanches et fériés', L.fmtH(T.dh), 'majoration en plus ' + L.fmtEur(T.de)) : '') + stat('Congés payés pris', L.fmtJ(T.cp), 'solde actuel ' + L.fmtJ(cpAll.total)) + '</div>';
    html += '<div class="muted small">Chaque ligne : chiffre calculé depuis tes saisies, avec en petit le chiffre du bulletin. Les mois sans détail saisi n\'ont que le bulletin. Touche un mois pour le détail.</div>';
    html += '<div class="tw"><table class="gt"><thead><tr><th>Mois</th><th>' + rate1() + ' %</th><th>' + rate2() + ' %</th><th>€ HS</th><th>Prime</th><th>Net</th><th>CP</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>Total</td><td>' + esc(L.fmtH(T.h25)) + '<small>' + esc(L.fmtH(T.b25)) + '</small></td><td>' + esc(L.fmtH(T.h50)) + '<small>' + esc(L.fmtH(T.b50)) + '</small></td><td>' + esc(L.fmtEur(T.eur)) + '</td><td>' + esc(L.fmtEur(T.pc)) + '<small>' + esc(L.fmtEur(T.pp)) + '</small></td><td>' + esc(L.fmtEur(T.ne)) + '<small>' + esc(L.fmtEur(T.nr)) + '</small></td><td>' + esc(L.fmtJ(T.cp)) + '</td></tr></tfoot></table></div>';
    // congés par période
    html += '<section class="card"><div class="ct">Congés par période (juin → mai)</div><table class="cmp"><thead><tr><th>Période</th><th>Acquis</th><th>Pris / posés</th><th>Solde</th></tr></thead><tbody>' +
      Object.keys(cpAll.per).sort().reverse().map(k => { const p = cpAll.per[k]; return '<tr><td>' + esc(+k < 2025 ? 'avant juin 2025' : L.periodLabel(+k)) + '</td><td>' + esc(L.fmtJ(p.acq)) + '</td><td>' + esc(L.fmtJ(p.pris)) + '</td><td><b>' + esc(L.fmtJ(p.solde)) + '</b></td></tr>'; }).join('') + '</tbody></table></section>';
    return html;
  }

  function vCal() {
    const { d, dayMap } = derived(); const c = d.cfg, m = ui.calMonth;
    const first = m + '-01'; const startGrid = L.weekStart(first);
    const cgDays = {}; for (const cg of d.conges) for (const x of L.congeDays(cg, c)) cgDays[x.date] = cg.kind;
    const work = {}; for (const e of d.entries) work[e.date] = (work[e.date] || 0) + (e.duree || 0);
    const today = L.todayISO();
    let html = monthNav('calMonth', m) + '<div class="cal"><div class="cw">L</div><div class="cw">M</div><div class="cw">M</div><div class="cw">J</div><div class="cw">V</div><div class="cw">S</div><div class="cw">D</div>';
    for (let i = 0; i < 42; i++) {
      const day = L.addDays(startGrid, i); if (i >= 35 && L.monthOf(day) !== m) break;
      const h = dayMap[day], fer = L.ferie(day), cg = cgDays[day];
      const cls = ['cd', L.monthOf(day) !== m ? 'out' : '', h === c.moi ? 'me' : h ? 'oth' : '', day === today ? 'today' : '', fer ? 'fer' : ''].join(' ');
      html += '<div class="' + esc(cls) + '" title="' + esc((fer || '') + (h ? ' · ' + h : '')) + '"><span class="dn">' + (+day.slice(8)) + '</span>' + (h && h !== c.moi ? '<span class="who">' + esc(h.slice(0, 3)) + '</span>' : '') + (cg ? '<span class="cgm ' + cg + '">' + (cg === 'cp' ? 'CP' : 'CS') + '</span>' : '') + (work[day] ? '<span class="wd">' + esc(L.fmtMin(work[day])) + '</span>' : '') + (fer ? '<span class="fl">férié</span>' : '') + '</div>';
    }
    html += '</div><div class="legend"><span class="lg me"></span>Toi d\'astreinte <span class="lg oth"></span>Collègue <span class="cgm cp">CP</span> Congé <span class="wd">1 h</span> Heures saisies</div>';
    const rows = d.planning.filter(r => r.to >= first && r.from <= L.addDays(L.addMonths(m, 1) + '-01', -1)).sort((a, b) => a.from < b.from ? -1 : 1);
    html += '<section class="card"><div class="ct">Planning d\'astreinte du mois <button class="btn sm" data-act="addPlan">+ Semaine</button></div>' +
      (rows.length ? rows.map(r => { let n = 0, pr = 0; for (let x = r.from; x <= r.to; x = L.addDays(x, 1)) if (dayMap[x] === r.holder) { n++; if (r.holder === c.moi) pr += L.primeUnits(x, c) * c.primeJour; } return '<button class="row" data-edit="planning" data-id="' + esc(r.id) + '"><span class="tag ' + (r.holder === c.moi ? 't-astreinte' : 't-oth') + '">' + esc(r.holder) + '</span><span class="rm"><b>' + esc(L.dayMonth(r.from)) + ' → ' + esc(L.dayMonth(r.to)) + '</b><small>' + esc(r.note || '') + '</small></span><span class="rv">' + n + ' j' + (r.holder === c.moi ? '<small>' + esc(L.fmtEur(pr)) + '</small>' : '') + '</span></button>'; }).join('') : '<p class="muted">Aucune semaine saisie.</p>') + '</section>';
    return html;
  }

  function vSettings() {
    const c = cfg();
    const sal = (c.salaires || []).slice().sort((a, b) => a.from < b.from ? -1 : 1);
    const f = (k, lab, type, step, help) => '<label class="fld"><span>' + lab + '</span><input data-cfg="' + esc(k) + '" type="' + esc(type) + '"' + (step ? ' step="' + esc(step) + '"' : '') + ' value="' + esc(c[k]) + '">' + (help ? '<small>' + help + '</small>' : '') + '</label>';
    return '<section class="card"><div class="ct">Langue / Language</div><div class="seg lang"><button type="button" data-act="lang" data-k="fr" class="' + (L.LANG === 'fr' ? 'on' : '') + '">Français</button><button type="button" data-act="lang" data-k="en" class="' + (L.LANG === 'en' ? 'on' : '') + '">English</button></div></section>' + (CAD ? CAD.affCard() : '') +
      helpCard() + modCard() + apkCard() + lockCard() + syncCard() + notifCard() + geoCard() + backupCard() + 
      '<section class="card"><div class="ct">Salaire brut annuel <button class="btn sm" data-act="addSal">+ Ajouter</button></div>' +
      sal.map((s, i) => '<div class="salr"><input type="date" data-sal="' + esc(i) + '" data-f="from" value="' + esc(s.from) + '"><input type="number" step="100" data-sal="' + esc(i) + '" data-f="brut" value="' + esc(s.brut) + '"><span>€</span><button class="x" data-act="delSal" data-k="' + esc(i) + '" aria-label="Supprimer">×</button></div>').join('') +
      '<small class="muted">Chaque salaire s\'applique à partir de sa date. Taux horaire = brut ÷ 12 ÷ ' + esc(c.heuresMois) + ' h.</small></section>' +
      (c.demo ? '<section class="card sug"><div class="ct">Données de démonstration</div><p class="small">Ces données sont fictives et servent à découvrir l\'appli. Quand tu es prêt, efface-les et saisis les tiennes.</p><div class="btns"><button class="btn pri" data-act="resetAll">Effacer et commencer</button></div></section>' : '') +
      '<section class="card"><div class="ct">Identité et notes de frais</div><div class="g2">' + f('nom', 'Nom', 'text') + f('prenom', 'Prénom', 'text') + '</div>' + f('entreprise', 'Entreprise', 'text') + f('remiseA', 'Notes de frais remises à', 'text') +
      ((c.abos || [])[0] ? '<div class="g2">' + '<label class="fld"><span>Abonnement</span><input data-abo="label" value="' + esc(c.abos[0].label) + '"></label><label class="fld"><span>Montant (€)</span><input type="number" step="0.01" data-abo="montant" value="' + esc(c.abos[0].montant) + '"></label></div><div class="g2"><label class="fld"><span>Jour du mois</span><input type="number" min="1" max="28" data-abo="jour" value="' + esc(c.abos[0].jour) + '"></label><label class="chk" style="align-self:center"><input type="checkbox" data-abo="actif"' + (c.abos[0].actif ? ' checked' : '') + '> Me le rappeler chaque mois</label></div>' : '') + '</section>' +
      '<section class="card"><div class="ct">Astreinte</div>' + f('primeJour', 'Prime par jour (€ brut)', 'number', '0.5') + f('primeMult', 'Coefficient week-end et férié', 'number', '0.5') + f('moi', 'Ton nom dans le planning', 'text') + '</section>' +
      convCard() + '<section class="card"><div class="ct">Récap et mail</div>' + f('heuresMois', 'Heures mensuelles', 'number', '0.01') + f('signature', 'Signature du mail', 'text') + '</section>' +
      '<section class="card"><div class="ct">Congés</div>' + f('entree', 'Date d\'entrée', 'date') + f('cpMois', 'Jours acquis par mois', 'number', '0.01') + f('vendredi', 'Vendredi entier compte', 'number', '0.5') + f('demiVendredi', 'Demi-vendredi compte', 'number', '0.5') + f('cpDepart', 'Ajustement de solde (j)', 'number', '0.5', 'À utiliser seulement si ton solde diffère du bulletin') + '</section>' +
      '<section class="card"><div class="ct">Estimation du net</div>' + f('tauxCotis', 'Cotisations salariales (% du brut)', 'number', '0.05', 'Environ 22 % : ajuste avec tes bulletins') + f('exoHS', 'Réduction de cotisations sur les HS (%)', 'number', '0.01') + f('transport', 'Remboursement transport (€ / mois)', 'number', '0.01')  + f('mutuelle', 'Mutuelle, part salariale (€ / mois)', 'number', '0.01')+ f('pasTaux', 'Taux de prélèvement à la source (%)', 'number', '0.1', 'Ton taux personnalisé, visible sur le bulletin') + '</section>' +
      '<section class="card"><div class="ct">Bulletins de paie</div><button class="btn sm" data-act="bulAll" style="margin:0 0 8px">Voir tous les bulletins PDF</button>' + Object.keys(S.bulletins).sort().reverse().map(m => '<button class="row" data-act="editBul" data-k="' + esc(m) + '"><span class="rm"><b>' + esc(L.monthLabel(m)) + (bulDoc(m) ? ' <span class="ok">· PDF</span>' : '') + '</b><small>' + esc(L.fmtH(+S.bulletins[m].hs25 || 0)) + ' ' + rl(1) + ' · ' + esc(L.fmtH(+S.bulletins[m].hs50 || 0)) + ' ' + rl(2) + ' · prime ' + esc(L.fmtEur(+S.bulletins[m].prime || 0)) + '</small></span><span class="rv">' + (S.bulletins[m].netPaye !== undefined && S.bulletins[m].netPaye !== '' ? esc(L.fmtEur(+S.bulletins[m].netPaye)) : '—') + '<small>brut ' + esc(L.fmtEur(+S.bulletins[m].brut || 0)) + '</small></span></button>').join('') + '<button class="btn" data-act="editBul" data-k="">+ Ajouter un bulletin</button></section>' +
      '<section class="card"><div class="ct">Données</div><p class="small muted">Tout est stocké uniquement dans ce navigateur, sur cet appareil. Exporte régulièrement pour garder une sauvegarde.</p><div class="btns"><button class="btn" data-act="loadDemo">Charger les données de démo</button><button class="btn danger" style="width:auto" data-act="resetAll">Tout effacer</button></div></section>' +
      '<section class="card"><div class="ct">Sauvegarde</div><div class="btns"><button class="btn" data-act="paste">Coller des interventions</button><button class="btn" data-act="exportJSON">Exporter (JSON)</button><button class="btn" data-act="exportCSV">Exporter (CSV)</button><label class="btn">Importer (JSON ou .ocbak)<input type="file" accept=".json,.ocbak,application/json,application/octet-stream" data-act="import" hidden></label></div><small class="muted">L\'import remplace les lignes ayant le même identifiant et ajoute les autres.</small><textarea id="exportBox" hidden readonly></textarea></section>';
  }

  // ---------- Statistiques ----------
  function monthRetenu(m, d, prime) { // chiffres du bulletin s'il existe, sinon calculés
    const r = L.monthRecap(m, d), b = S.bulletins[m], pc = prime.prime[m] || 0;
    const h25 = b ? +b.hs25 || 0 : r.h25, h50 = b ? +b.hs50 || 0 : r.h50;
    const hsEur = Math.round((h25 * r.eur25 + h50 * r.eur50) * 100) / 100;
    const pr = b ? +b.prime || 0 : pc;
    const n = L.netMonth(d.cfg, m, hsEur, pr, autresFor(m) + (b ? 0 : r.montantDim));
    const net = b && b.netPaye !== undefined && b.netPaye !== '' ? +b.netPaye : n.netPaye;
    return { m, h25, h50, hsEur: Math.round((hsEur + (b ? 0 : r.montantDim)) * 100) / 100, prime: pr, net, netEst: !(b && b.netPaye !== undefined && b.netPaye !== ''), fromBul: !!b, rec: r };
  }
  function periodMonths(d) {
    const c = d.cfg, end = L.monthOf(L.todayISO()); let start = /^\d{4}-\d{2}-\d{2}$/.test(c.entree || '') ? L.monthOf(c.entree) : end;
    if (start < L.addMonths(end, -600)) start = L.addMonths(end, -600);
    const months = []; for (let m = start; m <= end; m = L.addMonths(m, 1)) months.push(m);
    return months;
  }
  function vStats() {
    const { d, prime, dayMap } = derived(); const c = d.cfg;
    const all = periodMonths(d);
    const pers = [...new Set(all.map(L.periodOf))];
    const sel = ui.globalPer;
    const months = all.filter(m => sel === 'all' || L.periodOf(m) === +sel);
    const rows = months.map(m => monthRetenu(m, d, prime));
    const sum = k => rows.reduce((s, r) => s + r[k], 0);
    const inP = s => months.includes(L.monthOf(s));
    const astDays = Object.entries(dayMap).filter(([s, w]) => w === c.moi && inP(s) && s <= L.todayISO());
    const astWe = astDays.filter(([s]) => L.primeUnits(s, c) > 1).length;
    const inter = d.entries.filter(e => e.type === 'astreinte' && inP(e.date));
    const effs = inter.map(e => e.effMin || 0).sort((a, b) => a - b);
    const med = effs.length ? effs[Math.floor(effs.length / 2)] : 0;
    const cpAll = L.cpLedger(d.conges, c, L.monthOf(L.todayISO()), true);
    const cpPris = months.reduce((s, m) => s + (cpAll.byMonth[m] || 0), 0);
    const netRows = rows.filter(r => !r.netEst);
    const netMoy = netRows.length ? netRows.reduce((s, r) => s + r.net, 0) / netRows.length : 0;
    const opts = '<option value="all">Depuis l\'embauche</option>' + pers.map(p => '<option value="' + esc(p) + '"' + (String(p) === String(sel) ? ' selected' : '') + '>' + esc(L.periodLabel(p)) + '</option>').join('');
    let html = '<label class="sel">Période <select data-act="globalPer">' + opts + '</select></label>';
    html += '<div class="grid2 kpis">' +
      stat('Heures majorées', L.fmtH(sum('h25') + sum('h50')), L.fmtH(sum('h25')) + ' ' + rl(1) + ' · ' + L.fmtH(sum('h50')) + ' ' + rl(2)) +
      stat('Gain heures sup', L.fmtEur(sum('hsEur')), 'brut, ' + (months.length ? L.fmtEur(sum('hsEur') / months.length) : '0 €') + ' / mois') +
      stat('Prime d\'astreinte', L.fmtEur(sum('prime')), astDays.length + ' j de téléphone, dont ' + astWe + ' week-end ou férié') +
      stat('Net moyen', L.fmtEur(netMoy), 'sur ' + netRows.length + ' bulletin' + (netRows.length > 1 ? 's' : ''), 'acc') +
      stat('Interventions', String(inter.length), 'temps médian ' + L.fmtMin(med) + ' · ' + L.fmtMin(effs.reduce((s, x) => s + x, 0)) + ' au total') +
      stat('Congés pris', L.fmtJ(cpPris), 'solde actuel ' + L.fmtJ(cpAll.total)) + '</div>';
    html += '<div class="muted small">Chaque mois utilise les chiffres du bulletin quand il est saisi, sinon le calcul de l\'appli.</div>';
    html += chartCard('chHeures', 'Heures majorées par mois', [['var(--c1)', rl(1)], ['var(--c2)', rl(2)]]);
    html += chartCard('chNet', 'Net payé par mois', null, 'Barres claires : mois estimés, pas encore de bulletin.');
    html += chartCard('chPrime', 'Prime d\'astreinte par mois');
    // clients
    const byC = {}; for (const e of inter) { const k = (e.client || 'Sans client').trim() || 'Sans client'; (byC[k] = byC[k] || { n: 0, h: 0 }); byC[k].n++; byC[k].h += (e.duree || 0) / 60; }
    let cl = Object.entries(byC).sort((a, b) => b[1].n - a[1].n || b[1].h - a[1].h);
    if (cl.length > 12) { const others = cl.slice(11); const rest = others.reduce((s, [, v]) => ({ n: s.n + v.n, h: s.h + v.h }), { n: 0, h: 0 }); cl = cl.slice(0, 11).concat([['Autres (' + others.length + ' clients)', rest]]); }
    const maxN = Math.max(1, ...cl.map(([, v]) => v.n));
    html += '<section class="card"><div class="ct">Interventions par client</div>' + (cl.length ? cl.map(([k, v]) => '<div class="hb"><span class="hbl">' + esc(k) + '</span><span class="hbt"><span class="hbf" style="width:' + (v.n / maxN * 100).toFixed(1) + '%"></span></span><span class="hbv">' + v.n + '<small>' + esc(L.fmtH(v.h)) + '</small></span></div>').join('') : '<p class="muted">Aucune intervention sur la période.</p>') + '</section>';
    html += chartCard('chHeure', 'Interventions selon l\'heure de début', null, 'Nombre d\'interventions par tranche horaire.');
    // données pour les graphiques
    const lab = rows.map(r => L.MOIS_C[+r.m.slice(5) - 1].replace('.', '') + (rows.length > 12 ? ' ' + r.m.slice(2, 4) : ''));
    const full = rows.map(r => L.monthLabel(r.m));
    const hours = new Array(24).fill(0); for (const e of inter) { const p = (e.plages || [])[0]; if (p && p[0]) hours[+p[0].slice(0, 2)]++; }
    pendingCharts = [
      { id: 'chHeures', labels: lab, full, stacked: true, fmt: L.fmtH, series: [{ name: rl(1), color: '--c1', values: rows.map(r => r.h25) }, { name: rl(2), color: '--c2', values: rows.map(r => r.h50) }] },
      { id: 'chNet', labels: lab, full, fmt: L.fmtEur, est: rows.map(r => r.netEst), series: [{ name: 'Net payé', color: '--c1', values: rows.map(r => r.net) }] },
      { id: 'chPrime', labels: lab, full, fmt: L.fmtEur, series: [{ name: 'Prime', color: '--c1', values: rows.map(r => r.prime) }] },
      { id: 'chHeure', labels: hours.map((_, i) => i + ' h'), full: hours.map((_, i) => i + ' h – ' + (i + 1) + ' h'), fmt: v => String(v), every: 3, series: [{ name: 'Interventions', color: '--c1', values: hours }] }
    ];
    return html;
  }
  let pendingCharts = [];
  function chartCard(id, title, legend, note) {
    return '<section class="card"><div class="ct">' + esc(title) + '</div>' + (legend ? '<div class="lgd">' + legend.map(([c, l]) => '<span><i style="background:' + c + '"></i>' + esc(l) + '</span>').join('') + '</div>' : '') + '<div class="chart" id="' + esc(id) + '"></div>' + (note ? '<div class="muted small">' + esc(note) + '</div>' : '') + '</section>';
  }
  const niceMax = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  function drawChart(spec) {
    const el = document.getElementById(spec.id); if (!el) return;
    const W = el.clientWidth, H = 190, ml = 44, mr = 6, mt = 8, mb = 22, iw = W - ml - mr, ih = H - mt - mb;
    const n = spec.labels.length; if (!n || iw <= 0) { el.innerHTML = ''; return; }
    const tot = spec.labels.map((_, i) => spec.stacked ? spec.series.reduce((s, se) => s + (se.values[i] || 0), 0) : Math.max(...spec.series.map(se => se.values[i] || 0)));
    const mx = Math.max(...tot, 0) || 1; const raw = mx / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))); const step = [1, 2, 5, 10].map(k => k * p10).find(s => s >= raw); const nt = Math.max(1, Math.ceil(mx / step - 1e-9)); const ymax = step * nt; const y = v => mt + ih - v / ymax * ih;
    const band = iw / n, bw = Math.max(3, Math.min(28, band * 0.62));
    const css = getComputedStyle(document.documentElement);
    let g = '';
    for (let k = 0; k <= nt; k++) { const v = step * k, yy = y(v); g += '<line x1="' + esc(ml) + '" x2="' + (W - mr) + '" y1="' + esc(yy) + '" y2="' + esc(yy) + '" class="gl"/>' + '<text x="' + (ml - 6) + '" y="' + (yy + 4) + '" class="yl">' + esc(spec.fmt === L.fmtEur ? (v >= 1000 ? (v / 1000).toLocaleString(L.LOC) + ' k' : Math.round(v)) : spec.fmt(v).replace(' h', ' h')) + '</text>'; }
    const every = spec.every || Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 36))));
    let bars = '', labs = '';
    for (let i = 0; i < n; i++) {
      const x = ml + band * i + (band - bw) / 2; let base = 0;
      spec.series.forEach((se, si) => {
        const v = se.values[i] || 0; if (v <= 0) return;
        const y0 = y(base), y1 = y(base + v); base += v;
        const top = !spec.stacked || si === spec.series.length - 1 || spec.series.slice(si + 1).every(s2 => !(s2.values[i] > 0));
        const h = Math.max(1, y0 - y1 - (spec.stacked && base !== v ? 2 : 0)); const yt = y0 - h - (spec.stacked && base !== v ? 2 : 0);
        const r = top ? Math.min(4, bw / 2, h) : 0;
        const est = spec.est && spec.est[i];
        bars += '<path d="M' + x + ',' + (yt + h) + 'V' + (yt + r) + (r ? 'Q' + x + ',' + yt + ' ' + (x + r) + ',' + yt : '') + 'H' + (x + bw - r) + (r ? 'Q' + (x + bw) + ',' + yt + ' ' + (x + bw) + ',' + (yt + r) : '') + 'V' + (yt + h) + 'Z" style="fill:var(' + se.color + ')' + (est ? ';fill-opacity:.35' : '') + '"/>';
      });
      if (i % every === 0) labs += '<text x="' + (ml + band * i + band / 2) + '" y="' + (H - 6) + '" class="xl">' + esc(spec.labels[i]) + '</text>';
      bars += '<rect x="' + (ml + band * i) + '" y="' + esc(mt) + '" width="' + esc(band) + '" height="' + esc(ih) + '" class="hit" data-i="' + esc(i) + '"/>';
    }
    el.innerHTML = '<svg width="' + esc(W) + '" height="' + esc(H) + '" role="img" aria-label="' + esc(spec.id) + '">' + g + '<line x1="' + esc(ml) + '" x2="' + (W - mr) + '" y1="' + y(0) + '" y2="' + y(0) + '" class="bl"/>' + bars + labs + '</svg><div class="tip" hidden></div>';
    const tip = el.querySelector('.tip'), svg = el.querySelector('svg');
    const show = ev => {
      const t = ev.target.closest('.hit'); if (!t) { tip.hidden = true; return; }
      const i = +t.dataset.i;
      el.querySelectorAll('.hit').forEach(h => h.classList.toggle('on', h === t));
      tip.innerHTML = '<b>' + esc(spec.full[i]) + (spec.est && spec.est[i] ? ' (estimé)' : '') + '</b>' + spec.series.map(se => '<div>' + (spec.series.length > 1 ? '<i style="background:var(' + se.color + ')"></i>' + esc(se.name) + ' : ' : '') + esc(spec.fmt(se.values[i] || 0)) + '</div>').join('');
      tip.hidden = false;
      const bx = ml + band * i + band / 2; const tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(W - tw, bx - tw / 2)) + 'px'; tip.style.top = '0px';
    };
    svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show);
    svg.addEventListener('pointerleave', () => { tip.hidden = true; el.querySelectorAll('.hit.on').forEach(h => h.classList.remove('on')); });
  }
  const chartRO = new ResizeObserver(() => { if (ui.view === 'stats') pendingCharts.forEach(drawChart); });
  function drawCharts() { pendingCharts.forEach(drawChart); }

  // ---------- Export d'un mois ----------
  let excelP = null;
  function loadExcel() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if (excelP) return excelP;
    excelP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'src/vendor/exceljs.min.js'; s.onload = () => res(window.ExcelJS); s.onerror = () => { excelP = null; rej(new Error('load')); }; document.head.appendChild(s); });
    return excelP;
  }
  function monthData(m) {
    const { d, prime, dayMap } = derived(); const c = d.cfg;
    const rec = L.monthRecap(m, d), b = S.bulletins[m], pr = prime.prime[m] || 0;
    const net = L.netMonth(c, m, rec.montantHS, pr, autresFor(m) + rec.montantDim);
    const lignes = rec.list.map(e => { const r = rec.maj[e.id] || {}; return { date: e.date, type: e.type === 'hs' ? 'Heure sup' : 'Astreinte', semaine: r.week, plages: (e.plages || []).filter(p => p[0]).map(p => p[0] + '-' + (p[1] || '?')).join(' / '), duree_h: e.duree / 60, effectif_min: e.type === 'astreinte' ? (e.effMin ?? null) : null, h25: r.h25 || 0, h50: r.h50 || 0, h_dimanche_ferie: Math.round(((r.d1 || 0) + (r.d2 || 0)) * 100) / 100, client: e.client || '', collegue: e.collegue || '', statut: e.statut || '', priorite: e.prio || '', description: e.desc || '' }; });
    const first = m + '-01', last = L.addDays(L.addMonths(m, 1) + '-01', -1);
    const conges = []; for (const cg of d.conges) for (const x of L.congeDays(cg, c)) if (x.date >= first && x.date <= last) conges.push({ date: x.date, type: kindLabel[cg.kind] || cg.kind, demi: cg.demi === 'matin' ? 'Matin' : cg.demi === 'aprem' ? 'Après-midi' : '', jours: cg.kind === 'cp' ? x.val : x.raw, note: cg.note || '' });
    const astreinte = []; for (let x = L.addMonths(m, -1) + '-01'; x <= last; x = L.addDays(x, 1)) if (dayMap[x] === c.moi && L.payMonth(x, c, true) === m) astreinte.push({ date: x, jour: L.JOURS[L.dow(x)], ferie: L.ferie(x) || '', coefficient: L.primeUnits(x, c), prime: L.primeUnits(x, c) * c.primeJour });
    const primes = primesOf(m).map(p => ({ libelle: p.label, montant: +p.montant || 0 }));
    return { mois: m, libelle: L.monthLabel(m), taux_horaire: rec.taux, taux_hs25: rec.eur25, taux_hs50: rec.eur50, heures_25: rec.h25, heures_50: rec.h50, montant_hs: rec.montantHS, heures_dimanche_ferie: Math.round(rec.hDim * 100) / 100, montant_dimanche_ferie: rec.montantDim, prime_astreinte: pr, primes_exceptionnelles: primes, estimation: net, bulletin: b || null, lignes, conges, astreinte, mail: L.mailText(rec, c) };
  }
  async function exportMonth(fmt) {
    const m = ui.month, md = monthData(m), base = 'overclock-' + m;
    if (fmt === 'json') return offerFile(base + '.json', JSON.stringify(md, null, 2), 'application/json');
    if (fmt === 'csv') {
      const q = csvCell, nf = v => L.LANG === 'en' ? String(Math.round(v * 100) / 100) : String(Math.round(v * 100) / 100).replace('.', ',');
      const L2 = ['Récap ' + md.libelle, 'Heures ' + rl(1) + ';' + nf(md.heures_25), 'Heures ' + rl(2) + ';' + nf(md.heures_50), 'Montant HS (€);' + nf(md.montant_hs), 'Heures dimanche ou férié;' + nf(md.heures_dimanche_ferie), 'Majoration dimanche ou férié (€);' + nf(md.montant_dimanche_ferie), 'Prime astreinte (€);' + nf(md.prime_astreinte), 'Brut estimé (€);' + nf(md.estimation.brut), 'Net estimé (€);' + nf(md.estimation.netPaye), ''];
      L2.push(['Date', 'Type', 'Plages', 'Durée (h)', 'dont ' + rate1() + ' %', 'dont ' + rate2() + ' %', 'Client', 'Collègue', 'Statut', 'Priorité', 'Description'].join(';'));
      for (const r of md.lignes) L2.push([r.date, r.type, r.plages, nf(r.duree_h), nf(r.h25), nf(r.h50), r.client, r.collegue, r.statut, r.priorite, r.description].map((v, i) => i >= 3 && i <= 5 ? v : q(v)).join(';'));
      L2.push('', ['Date', 'Congé', 'Demi-journée', 'Jours', 'Note'].join(';'));
      for (const r of md.conges) L2.push([q(r.date), q(r.type), q(r.demi), nf(r.jours), q(r.note)].join(';'));
      L2.push('', ['Date', 'Jour', 'Férié', 'Coefficient', 'Prime (€)'].join(';'));
      for (const r of md.astreinte) L2.push([q(r.date), q(r.jour), q(r.ferie), r.coefficient, nf(r.prime)].join(';'));
      return offerFile(base + '.csv', '﻿' + L2.map(trCsv).join('\r\n'), 'text/csv');
    }
    toast('Préparation du fichier Excel…');
    let X; try { X = await loadExcel(); } catch (e) { return toast('Impossible de charger le module Excel, essaie le CSV', true); }
    const wb = new X.Workbook(); wb.creator = 'Overclock'; wb.created = new Date();
    const BLUE = 'FF2F5BEA', PALE = 'FFE8EEFE', LINE = 'FFD6DAE1', EUR = '#,##0.00 "€"', HRS = '0.00" h"';
    const head = (ws, row) => { row.eachCell(cl => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE } }; cl.alignment = { vertical: 'middle', wrapText: true }; cl.border = { bottom: { style: 'thin', color: { argb: LINE } } }; }); row.height = 22; };
    const title = (ws, t, sub) => { ws.mergeCells('A1:F1'); ws.getCell('A1').value = t; ws.getCell('A1').font = { size: 16, bold: true }; ws.getCell('A2').value = sub; ws.getCell('A2').font = { color: { argb: 'FF6B7280' } }; ws.addRow([]); };
    // Récap
    const r1 = wb.addWorksheet('Récap', { views: [{ showGridLines: false }] });
    r1.columns = [{ width: 34 }, { width: 18 }, { width: 18 }, { width: 14 }, { width: 14 }, { width: 14 }];
    title(r1, 'Récap ' + md.libelle, 'Heures sup, astreintes, congés et salaire · généré le ' + new Date().toLocaleDateString(L.LOC));
    const kv = (k, v, f, bv) => { const row = r1.addRow([k, v, bv ?? null]); if (f) { row.getCell(2).numFmt = f; row.getCell(3).numFmt = f; } row.eachCell(cl => cl.border = { bottom: { style: 'hair', color: { argb: LINE } } }); return row; };
    head(r1, r1.addRow(['', 'Calculé', 'Bulletin']));
    kv('Heures ' + rl(1), md.heures_25, HRS, b0(md.bulletin, 'hs25')); kv('Heures ' + rl(2), md.heures_50, HRS, b0(md.bulletin, 'hs50'));
    kv('Taux horaire', md.taux_horaire, '#,##0.0000 "€"'); kv('Montant heures sup', md.montant_hs, EUR); kv('Heures dimanche ou jour férié', md.heures_dimanche_ferie, HRS); kv('Majoration dimanche ou jour férié', md.montant_dimanche_ferie, EUR);
    kv('Prime d\'astreinte', md.prime_astreinte, EUR, b0(md.bulletin, 'prime'));
    for (const p of md.primes_exceptionnelles) kv(p.libelle, p.montant, EUR);
    kv('Salaire de base', md.estimation.base, EUR, b0(md.bulletin, 'base'));
    const rb = kv('Brut', md.estimation.brut, EUR, b0(md.bulletin, 'brut')); rb.font = { bold: true };
    kv('Cotisations salariales (estim.)', -md.estimation.cotis, EUR); kv('Net avant impôt', md.estimation.netAvant, EUR, b0(md.bulletin, 'netAvant'));
    kv('Impôt à la source', -md.estimation.pas, EUR, md.bulletin && md.bulletin.pas !== '' && md.bulletin.pas != null ? -md.bulletin.pas : null);
    const rn = kv('Net payé', md.estimation.netPaye, EUR, b0(md.bulletin, 'netPaye')); rn.font = { bold: true, size: 13, color: { argb: BLUE } }; rn.eachCell(cl => cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALE } });
    r1.addRow([]); kv('Jours d\'astreinte', md.astreinte.length); kv('Congés payés décomptés (j)', md.conges.filter(c => c.type === 'Congé payé').reduce((s, c) => s + c.jours, 0), '0.0');
    r1.addRow([]); const mh = r1.addRow(['Mail récapitulatif']); mh.font = { bold: true };
    r1.mergeCells('A' + (mh.number + 1) + ':F' + (mh.number + 1)); const mc = r1.getCell('A' + (mh.number + 1)); mc.value = md.mail; mc.alignment = { wrapText: true, vertical: 'top' }; r1.getRow(mh.number + 1).height = Math.min(409, 15 * md.mail.split('\n').length);
    // Lignes
    const r2 = wb.addWorksheet('Heures', { views: [{ state: 'frozen', ySplit: 1 }] });
    r2.columns = [{ header: 'Date', key: 'date', width: 12 }, { header: 'Type', key: 'type', width: 12 }, { header: 'Plages', key: 'plages', width: 20 }, { header: 'Durée retenue', key: 'duree_h', width: 13 }, { header: 'dont ' + rate1() + ' %', key: 'h25', width: 11 }, { header: 'dont ' + rate2() + ' %', key: 'h50', width: 11 }, { header: 'Client / site', key: 'client', width: 20 }, { header: 'Collègue', key: 'collegue', width: 14 }, { header: 'Statut', key: 'statut', width: 11 }, { header: 'Description', key: 'description', width: 60 }];
    head(r2, r2.getRow(1));
    md.lignes.forEach((r, i) => { const row = r2.addRow(Object.assign({}, r, { date: new Date(r.date + 'T12:00:00Z') })); row.getCell('date').numFmt = 'dd/mm/yyyy'; ['duree_h', 'h25', 'h50'].forEach(k => row.getCell(k).numFmt = HRS); row.getCell('description').alignment = { wrapText: true, vertical: 'top' }; if (i % 2) row.eachCell(cl => cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F8FA' } }); });
    if (md.lignes.length) { const n = md.lignes.length + 1, t = r2.addRow({ date: 'Total', duree_h: { formula: 'SUM(D2:D' + n + ')' }, h25: { formula: 'SUM(E2:E' + n + ')' }, h50: { formula: 'SUM(F2:F' + n + ')' } }); t.font = { bold: true }; ['duree_h', 'h25', 'h50'].forEach(k => t.getCell(k).numFmt = HRS); t.eachCell(cl => cl.border = { top: { style: 'thin' } }); r2.autoFilter = { from: 'A1', to: 'J' + n }; }
    // Congés
    const r3 = wb.addWorksheet('Congés', { views: [{ state: 'frozen', ySplit: 1 }] });
    r3.columns = [{ header: 'Date', key: 'date', width: 12 }, { header: 'Type', key: 'type', width: 16 }, { header: 'Demi-journée', key: 'demi', width: 14 }, { header: 'Jours décomptés', key: 'jours', width: 16 }, { header: 'Note', key: 'note', width: 30 }];
    head(r3, r3.getRow(1)); md.conges.forEach(r => { const row = r3.addRow(Object.assign({}, r, { date: new Date(r.date + 'T12:00:00Z') })); row.getCell('date').numFmt = 'dd/mm/yyyy'; });
    // Astreinte
    const r4 = wb.addWorksheet('Astreinte', { views: [{ state: 'frozen', ySplit: 1 }] });
    r4.columns = [{ header: 'Date', key: 'date', width: 12 }, { header: 'Jour', key: 'jour', width: 12 }, { header: 'Férié', key: 'ferie', width: 18 }, { header: 'Coefficient', key: 'coefficient', width: 12 }, { header: 'Prime (€)', key: 'prime', width: 12 }];
    head(r4, r4.getRow(1)); md.astreinte.forEach(r => { const row = r4.addRow(Object.assign({}, r, { date: new Date(r.date + 'T12:00:00Z') })); row.getCell('date').numFmt = 'dd/mm/yyyy'; row.getCell('prime').numFmt = EUR; });
    if (md.astreinte.length) { const n = md.astreinte.length + 1, t = r4.addRow({ date: 'Total', prime: { formula: 'SUM(E2:E' + n + ')' } }); t.font = { bold: true }; t.getCell('prime').numFmt = EUR; }
    trWb(wb, md.mail); const buf = await wb.xlsx.writeBuffer();
    return offerFile(base + '.xlsx', buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  // Traduction d'un classeur généré (noms d'onglets et cellules texte), sauf le texte du mail déjà dans la bonne langue
  function trWb(wb, keep) {
    if (L.LANG === 'fr') return;
    wb.eachSheet(ws => { ws.name = t(ws.name).slice(0, 31); ws.eachRow(r => r.eachCell(cl => { if (typeof cl.value === 'string' && cl.value !== keep) cl.value = t(cl.value); })); });
  }
  // Traduction d'un CSV champ par champ
  // Cellule CSV sûre : guillemets doublés et neutralisation des formules (=, +, -, @, tabulation) pour Excel/LibreOffice
  const csvCell = v => { let x = String(v ?? ''); if (/^[=+\-@\t\r]/.test(x) && !/^-?\d+([.,]\d+)?$/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; };
  const trCsv = line => L.LANG === 'fr' ? line : line.split(';').map(c => /^".*"$/.test(c) ? '"' + t(c.slice(1, -1).replace(/""/g, '"')).replace(/"/g, '""') + '"' : t(c)).join(';');
  const b0 = (b, k) => b && b[k] !== undefined && b[k] !== '' ? +b[k] : null;

  const FRAIS_ACTS = new Set(['bulDl', 'bulAll', 'ndfAdd', 'aboAdd', 'ndfOpen', 'ndfBack', 'lgAdd', 'lgEdit', 'lgFac', 'ndfPdf', 'ndfXlsx', 'ndfOds', 'ndfRem', 'ndfUnrem', 'ndfDel', 'docF', 'docOpen', 'docAdd', 'docNote', 'ndfImp']);
  // ================= Notes de frais, documents, demandes de congé =================
  const CAT = { client: 'Repas clientèle – prospection', mission: 'Frais de mission (repas interne, déplacement)', autre: 'Autres frais professionnels' };
  const CAT_S = { client: 'Repas client', mission: 'Mission', autre: 'Autres frais' };
  const SLOTS = { client: [14, 15, 16, 17, 18], mission: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29], autre: [31, 32] };
  const KIND = { facture: 'Facture', ndf: 'Note de frais', conge: 'Demande de congé', bulletin: 'Bulletin de paie', autre: 'Autre' };
  const bulDoc = m => m ? arr(S.docs || {}).find(d => d.kind === 'bulletin' && d.mois === m) : null;
  async function dlDoc(d) { try { const b = await fetchAsset(d.asset); await offerFile(d.fileName || (d.title + ((d.contentType || '').includes('pdf') ? '.pdf' : '.jpg')), new Blob([b], { type: d.contentType }), d.contentType); } catch (e) { toast(e.message, true); } }

  const LIB = { pdf: ['src/vendor/pdf-lib.min.js', 'PDFLib'], pdfw: ['src/vendor/pdf.worker.min.js', 'pdfjsWorker'], pdfjs: ['src/vendor/pdf.min.js', 'pdfjsLib'] };
  const libP = {};
  function lib(k) {
    const [url, g] = LIB[k];
    if (window[g]) return Promise.resolve(window[g]);
    return libP[k] || (libP[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = () => window[g] ? res(window[g]) : rej(new Error('module')); s.onerror = () => { libP[k] = null; rej(new Error('Module introuvable')); }; document.head.appendChild(s); }));
  }
  const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(b / 1024)) + ' Ko';
  const dFr = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
  const dFrC = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4) : '';
  const eur = v => (Math.round((+v || 0) * 100) / 100).toLocaleString(L.LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const noteTotal = n => (n.lignes || []).reduce((s, l) => s + (+l.montant || 0), 0);
  const ligneOk = l => !!(l.facture && S.docs[l.facture]) || !!l.papier;
  const noteMissing = n => (n.lignes || []).filter(l => !ligneOk(l)).length;
  const moisNom = m => { const s = L.MOIS[+m.slice(5) - 1]; return s.charAt(0).toUpperCase() + s.slice(1); };
  function guessType(f) {
    if (f.type && /^(application\/pdf|image\/(png|jpeg|webp|gif))$/.test(f.type)) return f.type;
    const e = (f.name.split('.').pop() || '').toLowerCase();
    return { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }[e] || '';
  }
  async function uploadDoc(file, meta) {
    const as = await getAssets(); if (!as) throw new Error('Envoi de fichiers indisponible ici');
    const type = guessType(file); if (!type) throw new Error('Format non pris en charge : PDF, JPG ou PNG');
    let r; try { r = await as.upload(file, { type }); } catch (e) {
      if (e && e.code === 'store_unavailable') { await new Promise(x => setTimeout(x, 800)); r = await as.upload(file, { type }); }
      else throw new Error(e && e.code === 'too_large' ? 'Fichier trop lourd (20 Mo max)' : 'Envoi impossible (' + (e && e.code || e) + ')');
    }
    const id = newId('d');
    const doc = Object.assign({ kind: 'autre', title: file.name, date: L.todayISO(), asset: r.id, contentType: r.contentType, size: r.sizeBytes, fileName: file.name, createdAt: new Date().toISOString() }, meta);
    await write('docs', id, doc);
    S.docs[id] = doc;
    return id;
  }
  function pickFile(accept) {
    return new Promise(async res => {
      accept = accept || 'application/pdf,image/*'; let cam = false;
      // Sur Android, proposer l'appareil photo (factures, bulletins papier)
      if (window.OCNative && /image/.test(accept)) { const c = await askMulti('Ajouter un fichier', [{ v: 'cam', label: 'Prendre une photo', pri: true }, { v: 'file', label: 'Choisir un fichier' }, { v: null, label: 'Annuler' }]); if (!c) return res(null); cam = c === 'cam'; }
      const i = document.createElement('input'); i.type = 'file'; i.accept = cam ? 'image/*' : accept; if (cam) i.setAttribute('capture', 'environment');
      i.onchange = () => res(i.files[0] || null); i.click();
    });
  }

  // ---------- Stockage des fichiers sur l'appareil (IndexedDB) ----------
  const IDB = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('overclock-files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('files', mode); const st = t.objectStore('files'); const out = fn(st); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); };
    return {
      put: (id, rec) => tx('readwrite', st => st.put(rec, id)),
      get: async id => { const db = await open(); return new Promise((res, rej) => { const r = db.transaction('files').objectStore('files').get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
      del: id => tx('readwrite', st => st.delete(id)),
      clear: () => tx('readwrite', st => st.clear())
    };
  })();
  const localAssets = {
    async upload(blob, o) {
      const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const type = (o && o.type) || blob.type || 'application/octet-stream';
      const buf = await blob.arrayBuffer();
      await IDB.put(id, { type, data: buf });
      return { id, sizeBytes: buf.byteLength, contentType: type };
    },
    async delete(id) { await IDB.del(id); return { deleted: true }; }
  };
  const getAssets = () => Promise.resolve(window.indexedDB ? localAssets : null);
  async function fetchAsset(id) { const r = await IDB.get(id); if (!r) throw new Error('Fichier introuvable sur cet appareil'); return new Uint8Array(r.data); }

  // ---------- Modèles de documents d'une entreprise (facultatif) ----------
  // Un fichier « overclock-modele » (JSON) apporte un fond PDF et la position des champs, et au besoin un tableur .ods à remplir.
  // Il reste sur l'appareil (IndexedDB) : rien n'est envoyé, rien d'une entreprise n'est dans le code. Format : voir MODELES.md.
  let MOD = null;
  const MOD_KEY = 'modele-entreprise', B64 = /^[A-Za-z0-9+/]+={0,2}$/;
  const PG = [595.28, 841.89];
  function cleanModele(o) {
    const bad = m => { throw new Error(m || 'Ce fichier de modèles n\'est pas valide'); };
    if (!o || o.format !== 'overclock-modele' || o.v !== 1) bad();
    const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : d;
    const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    const b64 = v => typeof v === 'string' && v.length < 12e6 && B64.test(v) ? v : bad();
    const champ = f => ({ c: str(f && f.c, 20), x: num(f && f.x, 0, 600, 0), y: num(f && f.y, 0, 850, 0), size: num(f && f.size, 4, 40, 9), bold: !!(f && f.bold), droite: !!(f && f.droite), fond: !!(f && f.fond), maxW: num(f && f.maxW, 10, 600, 0) });
    const champs = a => Array.isArray(a) ? a.slice(0, 60).map(champ) : [];
    const encre = a => Array.isArray(a) && a.length === 3 ? a.map(v => num(v, 0, 1, 0)) : [.05, .1, .35];
    const lignes = (o2, max) => { const r = {}; for (const k of ['client', 'mission', 'autre']) r[k] = (o2 && Array.isArray(o2[k]) ? o2[k] : []).slice(0, 60).map(v => num(v, 0, max, 0)).filter(Boolean); return r; };
    const cadre = g => { g = g || {}; return { x: num(g.x, 0, 600, 0), y: num(g.y, 0, 850, 0), w: num(g.w, 0, 600, 0), h: num(g.h, 0, 400, 0) }; };
    const m = { format: 'overclock-modele', v: 1, nom: str(o.nom, 60) || 'Entreprise' };
    if (o.ndf) {
      m.ndf = { pdf: b64(o.ndf.pdf), encre: encre(o.ndf.encre), champs: champs(o.ndf.champs), colonnes: champs(o.ndf.colonnes), lignes: lignes(o.ndf.lignes, 850), signature: cadre(o.ndf.signature) };
      if (o.ndf.ods) {
        const od = o.ndf.ods, cellules = {}, colonnes = {};
        for (const [k, v] of Object.entries(od.cellules || {}).slice(0, 200)) if (/^[A-Z]{1,2}\d{1,3}$/.test(k)) cellules[k] = str(v, 20);
        for (const [k, v] of Object.entries(od.colonnes || {}).slice(0, 20)) if (/^[A-Z]{1,2}$/.test(k)) colonnes[k] = str(v, 20);
        // Seules les parties utiles d'un .ods sont acceptées : ni macro, ni script, ni chemin qui sort du fichier
        const fichiers = (Array.isArray(od.fichiers) ? od.fichiers : []).slice(0, 40).map(f => ({ n: str(f && f.n, 120), d: b64(f && f.d) })).filter(f => /^(META-INF\/manifest\.xml|meta\.xml|styles\.xml|settings\.xml|Pictures\/[\w-]+\.(png|jpe?g))$/.test(f.n));
        const contenu = str(od.contenu, 3e6); if (!/^<\?xml/.test(contenu) || /<!DOCTYPE|<script:|<office:scripts>\s*<|xlink:href="(?!Pictures\/|\.\/Pictures\/)/i.test(contenu)) bad();
        m.ndf.ods = { contenu, fichiers, cellules, colonnes, lignes: lignes(od.lignes, 999) };
      }
    }
    if (o.conge) m.conge = { pdf: b64(o.conge.pdf), encre: encre(o.conge.encre), champs: champs(o.conge.champs), signature: cadre(o.conge.signature) };
    if (!m.ndf && !m.conge) bad();
    return m;
  }
  async function loadModele() { try { const r = await IDB.get(MOD_KEY); MOD = r && r.modele ? cleanModele(r.modele) : null; } catch (e) { MOD = null; } if (MOD) scheduleRender(); }
  async function saveModele(o) { const m = cleanModele(o); await modPage(m, 'ndf'); await modPage(m, 'conge'); await IDB.put(MOD_KEY, { modele: m }); MOD = m; }
  // Page 1 du fond, recopiée comme une image vectorielle dans un PDF neuf : liens, formulaires et actions éventuels du modèle ne suivent pas
  async function modPage(m, k) {
    const z = m[k]; if (!z) return null;
    const P = await lib('pdf'), doc = await P.PDFDocument.create();
    let bg; try { [bg] = await doc.embedPdf(unb64s(z.pdf), [0]); } catch (e) { throw new Error('Le PDF du modèle est illisible'); }
    const pg = doc.addPage(PG); pg.drawPage(bg, { x: 0, y: 0, width: PG[0], height: PG[1] });
    const f = await doc.embedFont(P.StandardFonts.Helvetica), fb = await doc.embedFont(P.StandardFonts.HelveticaBold), ink = P.rgb(...z.encre);
    const put = (h, v) => {
      let s = String(v ?? ''), size = h.size; const fn = h.bold ? fb : f; if (!s) return;
      if (h.maxW) { while (size > 5.5 && fn.widthOfTextAtSize(s, size) > h.maxW) size -= .25; while (s.length > 3 && fn.widthOfTextAtSize(s, size) > h.maxW) s = s.slice(0, -2) + '…'; }
      const w = fn.widthOfTextAtSize(s, size), x = h.droite ? h.x - w : h.x, y = PG[1] - h.y + size * .22 + 1;
      if (h.fond) pg.drawRectangle({ x: x - 1.5, y: y - size * .3, width: w + 3, height: size * 1.25, color: P.rgb(1, 1, 1) });
      pg.drawText(s, { x, y, size, font: fn, color: ink });
    };
    return { P, doc, pg, f, put };
  }
  function modLignes(note, lignes) { // place chaque dépense sur une ligne libre de sa rubrique
    const used = { client: 0, mission: 0, autre: 0 };
    return (note.lignes || []).slice().sort((a, b) => a.date < b.date ? -1 : 1).map(l => {
      const c = lignes[l.cat] ? l.cat : 'autre', pos = lignes[c][used[c]++];
      if (pos == null) throw new Error('Trop de lignes « ' + CAT_S[c] + ' » pour le modèle (' + lignes[c].length + ' max) : crée une deuxième note.');
      return [pos, l];
    });
  }
  const court = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4) : '';
  const MOD_COL = l => ({ date: dFr(l.date), nature: l.nature || '', montant: Math.round((+l.montant || 0) * 100) / 100, categorie: CAT_S[l.cat] || '' });
  const modVals = n => { const c = cfg(), tot = Math.round(noteTotal(n) * 100) / 100, cli = (n.lignes || []).filter(l => l.cat === 'client').reduce((s, l) => s + (+l.montant || 0), 0); return { mois: moisNom(n.mois), annee: n.mois.slice(0, 4), nom: c.nom || '', prenom: c.prenom || '', entreprise: c.entreprise || '', date: dFr(n.date), dateCourte: court(n.date), total: tot, totalEuro: eur(tot) + ' €', totalClient: Math.round(cli * 100) / 100 }; };
  const enTexte = v => typeof v === 'number' ? eur(v) : v;
  // Signature réduite et centrée dans son cadre (g : position depuis le haut), sans jamais en sortir
  async function modSign(k, g, bytes) {
    if (!bytes || !g || !g.w || !g.h) return;
    const img = await k.doc.embedPng(bytes), s = Math.min(g.w / img.width, g.h / img.height), w = img.width * s, h = img.height * s;
    k.pg.drawImage(img, { x: g.x + (g.w - w) / 2, y: PG[1] - g.y - g.h + (g.h - h) / 2, width: w, height: h });
  }
  async function modNdfPdf(note, withInvoices, sigBytes) {
    const z = MOD.ndf, k = await modPage(MOD, 'ndf'), V = modVals(note), rows = modLignes(note, z.lignes);
    for (const h of z.champs) k.put(h, enTexte(V[h.c]));
    for (const [y, l] of rows) { const C = MOD_COL(l); for (const h of z.colonnes) k.put(Object.assign({}, h, { y }), enTexte(C[h.c])); }
    await modSign(k, z.signature, sigBytes);
    if (withInvoices) await addInvoices(k, rows.map(r => r[1]));
    return await k.doc.save();
  }
  async function modAbsencePdf(V, sigBytes) {
    const z = MOD.conge, k = await modPage(MOD, 'conge'); for (const h of z.champs) k.put(h, V[h.c]);
    await modSign(k, z.signature, sigBytes);
    return await k.doc.save();
  }
  // Tableur .ods : cellules @@T_B14@@ / @@V_B14@@ / @@P_B14@@ remplacées, puis archive ZIP sans compression
  function modNdfOds(note) {
    const z = MOD.ndf.ods, V = modVals(note), m = {}; let xml = z.contenu;
    for (const [k, c] of Object.entries(z.cellules)) m[k] = V[c];
    for (const [row, l] of modLignes(note, z.lignes)) { const C = MOD_COL(l); for (const [col, c] of Object.entries(z.colonnes)) m[col + row] = C[c]; }
    const xesc = s => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
    for (const k of new Set([...xml.matchAll(/@@T_([A-Z]{1,2}\d{1,3})@@/g)].map(x => x[1]))) {
      const v = m[k], ty = v == null || v === '' ? '' : typeof v === 'number' ? 'float' : 'string', shown = ty ? enTexte(v) : '';
      xml = xml.split(' office:value-type="@@T_' + k + '@@"').join(ty ? ' office:value-type="' + ty + '"' : '')
        .split(' calcext:value-type="@@T_' + k + '@@"').join(ty ? ' calcext:value-type="' + ty + '"' : '')
        .split(' office:value="@@V_' + k + '@@"').join(ty === 'float' ? ' office:value="' + v + '"' : '')
        .split('<text:p>@@P_' + k + '@@</text:p>').join(shown ? '<text:p>' + xesc(shown) + '</text:p>' : '');
    }
    const te = new TextEncoder();
    return zipStore([['mimetype', te.encode('application/vnd.oasis.opendocument.spreadsheet')], ['content.xml', te.encode(xml)]].concat(z.fichiers.map(f => [f.n, unb64s(f.d)])));
  }
  function zipStore(files) {
    const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    const crc = u => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const parts = [], cen = []; let off = 0;
    for (const [name, data] of files) {
      const nm = new TextEncoder().encode(name), c = crc(data);
      const head = (sig, extra) => { const b = new Uint8Array(extra ? 46 : 30), d = new DataView(b.buffer); let o = 0; const w2 = v => { d.setUint16(o, v, true); o += 2; }, w4 = v => { d.setUint32(o, v, true); o += 4; }; w4(sig); if (extra) w2(20); w2(20); w2(0); w2(0); w2(0); w2(0x5c21); w4(c); w4(data.length); w4(data.length); w2(nm.length); w2(0); if (extra) { w2(0); w2(0); w2(0); w4(0); w4(off); } return b; };
      cen.push(head(0x02014b50, true), nm); const h = head(0x04034b50, false); parts.push(h, nm, data); off += h.length + nm.length + data.length;
    }
    const cs = cen.reduce((s, x) => s + x.length, 0), e = new Uint8Array(22), d = new DataView(e.buffer);
    d.setUint32(0, 0x06054b50, true); d.setUint16(8, files.length, true); d.setUint16(10, files.length, true); d.setUint32(12, cs, true); d.setUint32(16, off, true);
    const out = new Uint8Array(off + cs + 22); let o = 0; for (const x of parts.concat(cen, [e])) { out.set(x, o); o += x.length; } return out;
  }
  function modCard() {
    const has = MOD ? [MOD.ndf ? 'note de frais (PDF' + (MOD.ndf.ods ? ' et .ods' : '') + ')' : '', MOD.conge ? 'demande de congé (PDF)' : ''].filter(Boolean).map(t).join(', ') : '';
    return '<section class="card"><div class="ct">Modèles de mon entreprise</div>' +
      (MOD ? '<p class="small"><span class="ok">✓ ' + esc(MOD.nom) + '</span> : ' + esc(has) + '</p>' : '<p class="small muted">Sans modèle, l\'appli crée des documents neutres. Si ton entreprise a ses propres formulaires, importe le fichier de modèles qu\'on t\'a donné : tes notes de frais et tes demandes de congé sortiront à son format.</p>') +
      '<div class="btns"><label class="btn' + (MOD ? '' : ' pri') + '">' + (MOD ? 'Remplacer les modèles' : 'Importer les modèles') + '<input type="file" accept=".json,application/json,application/octet-stream" data-act="modImport" hidden></label>' + (MOD ? '<button class="btn" data-act="modDel">Revenir aux documents neutres</button>' : '') + '</div>' +
      '<small class="muted">Le fichier reste sur cet appareil, il n\'est envoyé nulle part.</small></section>';
  }
  async function importModele(o) {
    try { await saveModele(o); } catch (e) { toast(e.message || String(e), true); return; }
    render(); toast(t('Modèles importés :') + ' ' + MOD.nom);
  }

  // ---------- PDF génériques (sans modèle d'entreprise) ----------
  const A4 = [595.28, 841.89];
  async function pdfBase(title) {
    const P = await lib('pdf');
    const doc = await P.PDFDocument.create();
    const f = await doc.embedFont(P.StandardFonts.Helvetica), fb = await doc.embedFont(P.StandardFonts.HelveticaBold);
    const pg = doc.addPage(A4);
    const ink = P.rgb(0.1, 0.12, 0.16), mute = P.rgb(0.42, 0.45, 0.5), line = P.rgb(0.78, 0.8, 0.84), acc = P.rgb(0.18, 0.36, 0.92), soft = P.rgb(0.93, 0.95, 0.99);
    const T = (s, x, y, o) => { o = o || {}; const fn = o.bold ? fb : f, size = o.size || 10; s = t(String(s ?? '')); if (o.maxW) while (s.length > 3 && fn.widthOfTextAtSize(s, size) > o.maxW) s = s.slice(0, -2) + '…'; const w = fn.widthOfTextAtSize(s, size); pg.drawText(s, { x: o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, y, size, font: fn, color: o.color || ink }); };
    const box = (x, y, w, h, o) => pg.drawRectangle({ x, y, width: w, height: h, borderColor: (o && o.border) || line, borderWidth: 0.8, color: o && o.fill });
    const c = cfg();
    T(c.entreprise || '', 40, 800, { bold: true, size: 11, color: mute });
    T(title, 555, 798, { bold: true, size: 16, align: 'right' });
    pg.drawLine({ start: { x: 40, y: 786 }, end: { x: 555, y: 786 }, thickness: 1.2, color: acc });
    return { P, doc, pg, f, fb, T, box, ink, mute, line, acc, soft };
  }
  // Factures jointes à la suite de la note
  async function addInvoices(k, ls) {
    const { P, doc } = k;
    for (const l of ls) {
      const d = l.facture && S.docs[l.facture]; if (!d) continue;
      const bytes = await fetchAsset(d.asset);
      if ((d.contentType || '').includes('pdf')) {
        const src = await P.PDFDocument.load(bytes, { ignoreEncryption: true });
        (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p));
      } else if (/image\/(png|jpeg)/.test(d.contentType || '')) {
        const img = d.contentType.includes('png') ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        const p2 = doc.addPage(A4); const m = 36, maxW = A4[0] - 2 * m, maxH = A4[1] - 2 * m - 20;
        const s = Math.min(maxW / img.width, maxH / img.height, 1); const w = img.width * s, h = img.height * s;
        p2.drawText(t('Justificatif : ') + (l.nature || '') + ' – ' + dFr(l.date) + ' – ' + eur(l.montant) + ' €', { x: m, y: A4[1] - m, size: 9, font: k.f });
        p2.drawImage(img, { x: m + (maxW - w) / 2, y: m + (maxH - h) / 2, width: w, height: h });
      }
    }
  }
  async function buildNdfPdf(note, withInvoices, sigBytes) {
    if (MOD && MOD.ndf) return modNdfPdf(note, withInvoices, sigBytes);
    const c = cfg(), k = await pdfBase('NOTE DE FRAIS');
    const { P, doc, pg, T, box, soft, mute } = k;
    T('Mois : ' + moisNom(note.mois) + ' ' + note.mois.slice(0, 4), 555, 770, { align: 'right', size: 11 });
    box(40, 715, 515, 46, { fill: soft });
    T('Nom', 52, 744, { size: 8, color: mute }); T(c.nom || '', 52, 728, { bold: true, size: 11 });
    T('Prénom', 230, 744, { size: 8, color: mute }); T(c.prenom || '', 230, 728, { bold: true, size: 11 });
    T('Date de la note', 410, 744, { size: 8, color: mute }); T(dFr(note.date), 410, 728, { bold: true, size: 11 });
    let y = 690;
    const cols = [[40, 'Date'], [110, 'Nature de la dépense'], [430, 'Catégorie'], [555, 'Montant TTC']];
    const head = () => { box(40, y - 6, 515, 20, { fill: soft }); cols.forEach(([x, l], i) => T(l, i === 3 ? x - 8 : x + 8, y, { bold: true, size: 9, align: i === 3 ? 'right' : undefined })); y -= 22; };
    head();
    const ls = (note.lignes || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
    let cur = pg;
    for (const l of ls) {
      if (y < 170) { cur = doc.addPage(A4); y = 790; }
      const TT = (s, x, yy, o) => { k.pg = cur; T(s, x, yy, o); };
      if (cur !== pg) { cur.drawText(dFr(l.date), { x: 48, y, size: 9, font: k.f }); cur.drawText(String(l.nature || '').slice(0, 60), { x: 118, y, size: 9, font: k.f }); cur.drawText(eur(l.montant) + ' €', { x: 490, y, size: 9, font: k.f }); }
      else { T(dFr(l.date), 48, y, { size: 9 }); T(l.nature || '', 118, y, { size: 9, maxW: 300 }); T(CAT_S[l.cat] || 'Autres', 438, y, { size: 8.5, color: mute }); T(eur(l.montant) + ' €', 547, y, { size: 9, align: 'right' }); }
      cur.drawLine({ start: { x: 40, y: y - 6 }, end: { x: 555, y: y - 6 }, thickness: 0.4, color: k.line });
      y -= 20;
    }
    if (!ls.length) { T('Aucune dépense', 48, y, { size: 9, color: mute }); y -= 20; }
    // sous-totaux et total
    y -= 6;
    for (const cat of ['client', 'mission', 'autre']) { const s = ls.filter(l => (l.cat || 'autre') === cat).reduce((a, l) => a + (+l.montant || 0), 0); if (s) { T('Sous-total ' + t(CAT[cat]).toLowerCase(), 400, y, { size: 8.5, color: mute, align: 'right' }); T(eur(s) + ' €', 547, y, { size: 9, align: 'right' }); y -= 15; } }
    y -= 14; box(330, y - 10, 225, 30, { fill: soft, border: k.acc });
    T('TOTAL À REMBOURSER', 342, y, { bold: true, size: 10 }); T(eur(noteTotal(note)) + ' €', 545, y, { bold: true, size: 13, align: 'right', color: k.acc });
    // signatures
    const yy = 70;
    box(40, yy, 250, 80); T('Signature du salarié', 50, yy + 66, { size: 8.5, color: mute });
    box(305, yy, 250, 80); T('Visa du responsable', 315, yy + 66, { size: 8.5, color: mute });
    if (sigBytes) { const img = await doc.embedPng(sigBytes), W = 230, H = 48, r = Math.min(W / img.width, H / img.height); pg.drawImage(img, { x: 50 + (W - img.width * r) / 2, y: yy + 8 + (H - img.height * r) / 2, width: img.width * r, height: img.height * r }); }
    T('Les justificatifs sont joints en annexe de ce document.', 40, 40, { size: 8, color: mute });
    if (withInvoices) await addInvoices(k, ls);
    return await doc.save();
  }
  async function buildAbsencePdf(group, sigBytes) {
    if (MOD && MOD.conge) {
      const c = cfg(), cp = group.filter(x => x.kind === 'cp'), ex = group.filter(x => x.kind !== 'cp');
      const du = list => { if (!list.length) return ['', '']; const fr = list.map(x => x.from).sort()[0], tt = list.map(x => x.to || x.from).sort().slice(-1)[0], one = list.length === 1 && list[0].demi && fr === tt; return [dFr(fr) + (one ? (list[0].demi === 'matin' ? ' matin' : ' ap.-midi') : ''), dFr(tt)]; };
      const why = ex.length ? [...new Set(ex.map(x => (x.note || '').replace(/^Congé\s+/i, '').replace(/\s*\(.*\)\s*$/, '').trim()).filter(Boolean))].join(', ') || 'Événement familial' : '';
      const [a, b] = du(cp), [e, f] = du(ex);
      return modAbsencePdf({ nom: c.nom || '', prenom: c.prenom || '', entreprise: c.entreprise || '', cpDu: a, cpAu: b, exDu: e, exAu: f, motif: why.charAt(0).toUpperCase() + why.slice(1), date: dFr(L.todayISO()) }, sigBytes);
    }
    const c = cfg(), k = await pdfBase('DEMANDE D\'ABSENCE');
    const { doc, pg, T, box, soft, mute, P } = k;
    box(40, 720, 515, 46, { fill: soft });
    T('Nom', 52, 749, { size: 8, color: mute }); T(c.nom || '', 52, 733, { bold: true, size: 12 });
    T('Prénom', 300, 749, { size: 8, color: mute }); T(c.prenom || '', 300, 733, { bold: true, size: 12 });
    T('Je souhaite prendre :', 40, 690, { bold: true, size: 11 });
    const span = list => { if (!list.length) return null; const fr = list.map(x => x.from).sort()[0], tt = list.map(x => x.to || x.from).sort().slice(-1)[0]; const one = list.length === 1 && list[0].demi && fr === tt; return [dFr(fr) + (one ? (list[0].demi === 'matin' ? ' (matin)' : ' (après-midi)') : ''), dFr(tt)]; };
    const days = list => list.reduce((s, x) => s + L.congeDays(x, c).reduce((a, d) => a + (x.kind === 'cp' ? d.val : d.raw), 0), 0);
    const rows = [['cp', 'Congé payé'], ['special', 'Congé spécial / événement familial'], ['autre', 'Absence non décomptée des congés']];
    let y = 660;
    for (const [kind, label] of rows) {
      const list = group.filter(x => x.kind === kind), sp = span(list);
      box(40, y - 10, 14, 14, { fill: sp ? k.acc : undefined });
      if (sp) pg.drawText('X', { x: 43.5, y: y - 6.5, size: 10, font: k.fb, color: P.rgb(1, 1, 1) });
      T(label, 64, y - 6, { size: 10.5 });
      T('du', 300, y - 6, { size: 9, color: mute }); T(sp ? sp[0] : '…………………', 318, y - 6, { size: 10, bold: !!sp });
      T('au', 430, y - 6, { size: 9, color: mute }); T(sp ? sp[1] : '…………………', 448, y - 6, { size: 10, bold: !!sp });
      if (sp) T(String(days(list)).replace('.', ',') + ' j', 555, y - 22, { size: 8.5, color: mute, align: 'right' });
      y -= 40;
    }
    const why = [...new Set(group.filter(x => x.kind !== 'cp').map(x => (x.note || '').trim()).filter(Boolean))].join(', ');
    T('Motif / précisions : ' + (why || ''), 40, y, { size: 9.5, maxW: 515 }); y -= 40;
    // date + signature du demandeur
    box(40, y - 60, 515, 70);
    T('Date de la demande', 52, y - 8, { size: 8, color: mute }); T(dFr(L.todayISO()), 52, y - 26, { bold: true, size: 12 });
    T('Signature du demandeur', 300, y - 8, { size: 8, color: mute });
    if (sigBytes) {
      const img = await doc.embedPng(sigBytes); const bw = 240, bh = 40, s = Math.min(bw / img.width, bh / img.height);
      pg.drawImage(img, { x: 300, y: y - 56 + (bh - img.height * s) / 2, width: img.width * s, height: img.height * s });
    }
    y -= 100;
    T('Réponse du responsable', 40, y, { bold: true, size: 11 }); y -= 16;
    box(40, y - 80, 515, 84);
    box(52, y - 20, 12, 12); T('Accordé', 70, y - 18, { size: 10 }); box(150, y - 20, 12, 12); T('Refusé', 168, y - 18, { size: 10 });
    T('Date :', 300, y - 18, { size: 9, color: mute }); T('Nom et signature :', 300, y - 40, { size: 9, color: mute }); T('Motif du refus :', 52, y - 44, { size: 9, color: mute });
    return await doc.save();
  }
  async function buildNdfXlsx(note) {
    const X = await loadExcel(); const c = cfg();
    const wb = new X.Workbook(); const ws = wb.addWorksheet('Note de frais', { views: [{ showGridLines: false }] });
    ws.columns = [{ width: 13 }, { width: 48 }, { width: 22 }, { width: 14 }];
    ws.mergeCells('A1:D1'); ws.getCell('A1').value = 'Note de frais – ' + moisNom(note.mois) + ' ' + note.mois.slice(0, 4); ws.getCell('A1').font = { size: 16, bold: true };
    ws.addRow([c.entreprise || '']); ws.addRow(['Nom', (c.nom || '') + ' ' + (c.prenom || '')]); ws.addRow(['Date', dFr(note.date)]); ws.addRow([]);
    const h = ws.addRow(['Date', 'Nature', 'Catégorie', 'Montant TTC']);
    h.eachCell(cl => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2F5BEA' } }; });
    const first = h.number + 1;
    for (const l of (note.lignes || []).slice().sort((a, b) => a.date < b.date ? -1 : 1)) { const r = ws.addRow([dFr(l.date), l.nature || '', CAT_S[l.cat] || 'Autres', +l.montant || 0]); r.getCell(4).numFmt = '#,##0.00 "€"'; }
    const last = ws.lastRow.number;
    const t = ws.addRow(['', 'TOTAL À REMBOURSER', '', { formula: 'SUM(D' + first + ':D' + Math.max(first, last) + ')', result: noteTotal(note) }]);
    t.font = { bold: true }; t.getCell(4).numFmt = '#,##0.00 "€"';
    trWb(wb); return new Uint8Array(await wb.xlsx.writeBuffer());
  }
  const ndfName = (n, ext) => t('Note_de_frais_') + moisNom(n.mois).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '_' + n.mois.slice(0, 4) + '.' + ext;
  async function saveBytes(name, bytes, mime) { return offerFile(name, new Blob([bytes], { type: mime }), mime); }

  // ---------- Demande d'autorisation d'absence ----------
  function congeGroup(id) {
    const all = arr(S.conges).filter(x => x.from).sort((a, b) => a.from < b.from ? -1 : 1);
    const i = all.findIndex(x => x.id === id); if (i < 0) return [];
    const to = x => x.to || x.from; let a = i, b = i;
    while (a > 0 && L.addDays(to(all[a - 1]), 1) >= all[a].from) a--;
    while (b < all.length - 1 && L.addDays(to(all[b]), 1) >= all[b + 1].from) b++;
    return all.slice(a, b + 1);
  }
  function genDemande(id) {
    const g = congeGroup(id); if (!g.length) return;
    sigPad(async sig => {
      try {
        toast('Préparation de la demande…');
        const bytes = await buildAbsencePdf(g, sig);
        const fr = g[0].from, tt = g.map(x => x.to || x.from).sort().slice(-1)[0];
        const name = t('Demande_absence_') + dFr(fr).replace(/\//g, '-') + (tt !== fr ? '_' + dFr(tt).replace(/\//g, '-') : '') + '.pdf';
        openViewer({ bytes, contentType: 'application/pdf', title: 'Demande d\'absence' + (sig ? ' signée' : ''), fileName: name });
      } catch (e) { toast(e.message || String(e), true); }
    });
  }
  async function attachDemande(ids) {
    const file = await pickFile('application/pdf,image/*'); if (!file) return;
    toast('Envoi du fichier…');
    const g = ids.map(i => S.conges[i]).filter(Boolean);
    const fr = g.map(x => x.from).sort()[0], tt = g.map(x => x.to || x.from).sort().slice(-1)[0];
    const docId = await uploadDoc(file, { kind: 'conge', title: 'Demande de congé ' + dFr(fr) + (tt !== fr ? ' → ' + dFr(tt) : ''), date: fr, congeIds: ids });
    for (const i of ids) await write('conges', i, Object.assign({}, S.conges[i], { demande: docId }));
    toast('Demande signée enregistrée');
    return docId;
  }

  // ---------- Signature ----------
  function sigPad(onDone, o) {
    o = o || { titre: 'Signer la demande', aide: 'Signe avec le doigt dans le cadre. La signature est placée dans la case « Signature du demandeur » et n\'est pas conservée.' };
    const f = openSheet(o.titre, '<div class="sigwrap"><canvas id="sigc"></canvas><span class="sigline"></span></div><div class="btns"><button type="button" class="btn sm" id="sigClr">Effacer</button><button type="button" class="btn sm" id="sigNo">Générer sans signature</button></div><small class="muted">' + esc(o.aide) + '</small>',
      async () => {
        if (!drawn) { toast('Signe dans le cadre, ou choisis « sans signature »', true); return false; }
        const ctx = cv.getContext('2d'), d = ctx.getImageData(0, 0, cv.width, cv.height).data;
        let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const p = 6, out = document.createElement('canvas'); out.width = x1 - x0 + 2 * p; out.height = y1 - y0 + 2 * p;
        out.getContext('2d').drawImage(cv, x0 - p, y0 - p, out.width, out.height, 0, 0, out.width, out.height);
        const blob = await new Promise(r => out.toBlob(r, 'image/png'));
        const bytes = new Uint8Array(await blob.arrayBuffer());
        setTimeout(() => onDone(bytes), 50);
      });
    f.querySelector('header .pri').textContent = 'Signer';
    const cv = f.querySelector('#sigc'); let drawn = false, drawing = false, last = null;
    const fit = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#13235c'; };
    requestAnimationFrame(fit);
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); drawing = true; last = pos(e); const ctx = cv.getContext('2d'); ctx.beginPath(); ctx.arc(last[0], last[1], 1.1, 0, 7); ctx.fillStyle = '#13235c'; ctx.fill(); drawn = true; });
    cv.addEventListener('pointermove', e => { if (!drawing) return; e.preventDefault(); const p = pos(e), ctx = cv.getContext('2d'); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; drawn = true; });
    const end = () => { drawing = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    f.querySelector('#sigClr').onclick = () => { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); drawn = false; };
    f.querySelector('#sigNo').onclick = () => { closeSheet(); setTimeout(() => onDone(null), 50); };
  }

  // ---------- Visionneuse intégrée (PDF et images) ----------
  async function openViewer(o) { // o: {docId} ou {bytes, contentType, title, fileName}
    let { bytes, contentType, title, fileName } = o, asset = null;
    if (o.docId) { const d = S.docs[o.docId]; if (!d) return toast('Document introuvable', true); contentType = d.contentType; title = d.title; fileName = d.fileName || (d.title + ((d.contentType || '').includes('pdf') ? '.pdf' : '.jpg')); asset = d.asset; }
    const v = $('#viewer');
    v.innerHTML = '<div class="vw"><header><button type="button" class="x" data-vclose aria-label="Fermer">×</button><h2>' + esc(title || 'Document') + '</h2><button type="button" class="btn pri sm" data-vdl>Télécharger</button></header><div class="vb" id="vbody"><div class="loading">Chargement…</div></div></div>';
    v.querySelector('[data-vclose]').onclick = () => v.close();
    const dl = v.querySelector('[data-vdl]');
    dl.onclick = () => bytes ? offerFile(fileName || 'document', new Blob([bytes], { type: contentType }), contentType) : toast('Patiente, le document se charge', true);
    if (!v.open) v.showModal();
    const body = v.querySelector('#vbody');
    try {
      if (!bytes) bytes = await fetchAsset(asset);
      if ((contentType || '').includes('pdf')) {
        await lib('pdfw'); const pdfjs = await lib('pdfjs');
        pdfjs.GlobalWorkerOptions.workerSrc = LIB.pdfw[0];
        const pdf = await pdfjs.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
        body.innerHTML = '<div class="muted small">' + pdf.numPages + ' page' + (pdf.numPages > 1 ? 's' : '') + '</div>';
        const W = Math.max(200, Math.min(body.clientWidth - 8, 900)), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        for (let i = 1; i <= pdf.numPages; i++) {
          if (!v.open) break;
          const page = await pdf.getPage(i); const vp0 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: W / vp0.width * dpr });
          const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.style.width = W + 'px'; c.style.height = Math.round(vp.height / dpr) + 'px'; c.className = 'vpage';
          body.appendChild(c);
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        }
      } else {
        const url = URL.createObjectURL(new Blob([bytes], { type: contentType }));
        body.innerHTML = '<img class="vimg" alt="" src="' + esc(url) + '">';
      }
    } catch (e) { body.innerHTML = '<p class="warn">Impossible d\'afficher le document : ' + esc(e.message || String(e)) + '</p><p class="muted">Utilise « Télécharger ».</p>'; }
  }

  // ---------- Vue Frais ----------
  function abosDus() { // abonnements dont la facture du mois n'est pas encore saisie
    const c = cfg(), out = [], t = L.todayISO(), m = L.monthOf(t);
    for (const a of (c.abos || [])) {
      if (!a.actif) continue;
      const day = m + '-' + L.pad(Math.min(a.jour, 28));
      if (t < day) continue;
      const has = arr(S.ndf || {}).some(n => (n.lignes || []).some(l => L.monthOf(l.date) === m && (l.nature || '').toLowerCase().includes((a.cle || a.label).toLowerCase())));
      if (!has) out.push(Object.assign({ date: day }, a));
    }
    return out;
  }
  function vFrais() {
    if (ui.ndfOpen && S.ndf[ui.ndfOpen]) return vNote(ui.ndfOpen);
    ui.ndfOpen = null;
    const notes = arr(S.ndf || {}).sort((a, b) => (b.mois + (b.date || '')) < (a.mois + (a.date || '')) ? -1 : 1);
    let html = '<div class="btns" style="margin:8px 0"><button class="btn pri" data-act="ndfAdd">+ Nouvelle dépense</button></div>';
    for (const a of abosDus()) html += '<section class="card sug"><div class="ct">' + esc(a.label) + ' du ' + esc(dFr(a.date)) + '</div><div class="hrow">' + esc(eur(a.montant)) + ' € · pas encore dans tes notes de frais.</div><div class="btns" style="margin-top:8px"><button class="btn pri sm" data-act="aboAdd" data-k="' + esc(a.label) + '">Ajouter avec la facture</button></div></section>';
    const todo = notes.filter(n => n.statut !== 'remise');
    if (!notes.length) html += '<p class="muted">Aucune note de frais.</p>';
    for (const n of notes) {
      const miss = noteMissing(n), rem = n.statut === 'remise';
      html += '<button class="row nrow" data-act="ndfOpen" data-k="' + esc(n.id) + '"><span class="tag ' + (rem ? 't-oth' : 't-pr') + '">' + (rem ? 'Remise' : 'Brouillon') + '</span><span class="rm"><b>' + esc(moisNom(n.mois) + ' ' + n.mois.slice(0, 4)) + '</b><small>' + (n.lignes || []).length + ' dépense' + ((n.lignes || []).length > 1 ? 's' : '') + (rem && n.remise ? ' · remise à ' + esc(cfg().remiseA || 'la comptabilité') + ' le ' + esc(dFr(n.remise)) : '') + (miss ? ' · <span class="warn">' + miss + ' facture' + (miss > 1 ? 's' : '') + ' manquante' + (miss > 1 ? 's' : '') + '</span>' : '') + '</small></span><span class="rv">' + esc(eur(noteTotal(n))) + ' €</span></button>';
    }
    if (todo.length) html = '<div class="muted small">' + todo.length + ' note' + (todo.length > 1 ? 's' : '') + ' à remettre</div>' + html;
    return html;
  }
  function vNote(id) {
    const n = S.ndf[id], miss = noteMissing(n), rem = n.statut === 'remise';
    const ls = (n.lignes || []).map((l, i) => Object.assign({ i }, l)).sort((a, b) => a.date < b.date ? -1 : 1);
    let html = '<button class="link" data-act="ndfBack">‹ Toutes les notes</button>';
    html += '<section class="card"><div class="ct">Note de frais · ' + esc(moisNom(n.mois) + ' ' + n.mois.slice(0, 4)) + '<span class="tag ' + (rem ? 't-oth' : 't-pr') + '">' + (rem ? 'Remise' : 'Brouillon') + '</span></div>' +
      '<div class="g2"><label class="fld"><span>Mois</span><input type="month" data-nf="mois" value="' + esc(n.mois) + '"></label><label class="fld"><span>Date de la note</span><input type="date" data-nf="date" value="' + esc(n.date || '') + '"></label></div>' +
      '<div class="ntot"><span>Total à rembourser</span><b>' + esc(eur(noteTotal(n))) + ' €</b></div></section>';
    html += '<section class="card"><div class="ct">Dépenses <button class="btn sm" data-act="lgAdd">+ Ajouter</button></div>';
    if (!ls.length) html += '<p class="muted">Aucune dépense.</p>';
    for (const l of ls) {
      const d = l.facture && S.docs[l.facture];
      html += '<div class="ndl"><button class="row" data-act="lgEdit" data-k="' + esc(l.i) + '"><span class="tag t-hs">' + esc(CAT_S[l.cat] || 'Autres') + '</span><span class="rm"><b>' + esc(l.nature || '') + '</b><small>' + esc(dFr(l.date)) + ' · ' + (d ? '<span class="ok">✓ facture : ' + esc(d.title) + '</span>' : l.papier ? '<span class="ok">✓ facture papier</span>' : '<span class="warn">facture manquante</span>') + '</small></span><span class="rv">' + esc(eur(l.montant)) + ' €</span></button>' +
        (d ? '<button class="link" data-view="' + esc(d.id) + '">Voir la facture</button>' : '<button class="link" data-act="lgFac" data-k="' + esc(l.i) + '">Ajouter la facture</button>') + '</div>';
    }
    html += '</section>';
    html += '<section class="card"><div class="ct">Imprimer et remettre</div>' +
      (miss ? '<p class="warn small">' + miss + ' dépense' + (miss > 1 ? 's' : '') + ' sans facture : ajoute-la ou coche « facture papier » avant de remettre la note.</p>' : '<p class="ok small">Toutes les factures sont là.</p>') +
      '<div class="btns"><button class="btn pri" data-act="ndfPdf">PDF à imprimer</button><button class="btn" data-act="ndfXlsx">Fichier Excel</button>' + (MOD && MOD.ndf && MOD.ndf.ods ? '<button class="btn" data-act="ndfOds">Fichier .ods</button>' : '') + (n.pdf && S.docs[n.pdf] ? '<button class="btn" data-view="' + esc(n.pdf) + '">Copie archivée</button>' : '<button class="btn" data-act="ndfImp">Ajouter le PDF déjà remis</button>') + '</div>' +
      '<small class="muted">Le PDF contient la note de frais suivie des factures. Une copie est gardée dans Docs.</small>' +
      '<div class="btns" style="margin-top:12px">' + (rem ? '<button class="btn" data-act="ndfUnrem">Annuler la remise (' + esc(dFr(n.remise)) + ')</button>' : '<button class="btn pri" data-act="ndfRem">Remise à ' + esc(cfg().remiseA || 'la comptabilité') + ' aujourd\'hui</button>') + '</div>' +
      '<div class="btns" style="margin-top:12px"><button class="btn danger" data-act="ndfDel">Supprimer la note</button></div></section>';
    return html;
  }
  function noteForMonth(m) {
    const open = arr(S.ndf || {}).filter(n => n.mois === m && n.statut !== 'remise').sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1)[0];
    if (open) return open.id;
    const id = newId('n'); S.ndf[id] = { mois: m, date: L.todayISO() < m + '-01' ? m + '-01' : (L.monthOf(L.todayISO()) === m ? L.todayISO() : L.addDays(L.addMonths(m, 1) + '-01', -1)), lignes: [], statut: 'brouillon' };
    return id;
  }
  function formLigne(noteId, idx, preset) {
    const n = noteId ? S.ndf[noteId] : null;
    const l = n && idx != null ? n.lignes[idx] : Object.assign({ cat: 'autre', date: L.todayISO(), nature: '', montant: '', facture: null, papier: false }, preset || {});
    const facs = arr(S.docs || {}).filter(d => d.kind === 'facture').sort((a, b) => (b.date || '') < (a.date || '') ? -1 : 1);
    const cur = l.facture && S.docs[l.facture];
    let newFile = null;
    const f = openSheet(idx != null ? 'Modifier la dépense' : 'Nouvelle dépense',
      fld('Catégorie', '<select name="cat">' + Object.entries(CAT).map(([k, v]) => '<option value="' + esc(k) + '"' + (l.cat === k ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>') +
      '<div class="g2">' + fld('Date', '<input type="date" name="date" required value="' + esc(l.date) + '">') + fld('Montant TTC (€)', '<input type="number" name="montant" step="0.01" min="0" inputmode="decimal" required value="' + esc(l.montant) + '">') + '</div>' +
      fld('Nature', '<input name="nature" list="natures" required value="' + esc(l.nature) + '"><datalist id="natures"><option value="Abonnement logiciel"><option value="Repas suite à un déplacement chez "><option value="Titre de transport – déplacement chez "><option value="Taxi – déplacement chez "></datalist>') +
      '<div class="fld"><span>Facture</span><div id="facBox"></div>' +
      '<div class="btns"><button type="button" class="btn sm" id="facUp">Joindre un fichier (PDF, photo)</button></div>' +
      (facs.length ? '<select name="facExist"><option value="">… ou choisir une facture déjà enregistrée</option>' + facs.map(d => '<option value="' + esc(d.id) + '"' + (l.facture === d.id ? ' selected' : '') + '>' + esc(d.title + ' – ' + dFr(d.date)) + '</option>').join('') + '</select>' : '') +
      '<label class="chk"><input type="checkbox" name="papier"' + (l.papier ? ' checked' : '') + '> J\'ai la facture en papier (je l\'agrafe à la note)</label></div>',
      async form => {
        const montant = +String(fv(form, 'montant')).replace(',', '.');
        if (!fv(form, 'date') || !fv(form, 'nature') || !(montant > 0)) { toast('Date, nature et montant sont obligatoires', true); return false; }
        let fac = fv(form, 'facExist') || (cur ? cur.id : null);
        if (newFile) {
          toast('Envoi de la facture…');
          try { fac = await uploadDoc(newFile, { kind: 'facture', title: fv(form, 'nature'), date: fv(form, 'date'), montant }); } catch (e) { toast(e.message, true); return false; }
        }
        const nid = noteId || noteForMonth(L.payMonth(fv(form, 'date'), cfg()));
        const note = Object.assign({ lignes: [] }, S.ndf[nid]); note.lignes = (note.lignes || []).slice();
        const line = { id: l.id || newId('l'), cat: fv(form, 'cat'), date: fv(form, 'date'), nature: fv(form, 'nature'), montant: Math.round(montant * 100) / 100, facture: fac || null, papier: form.elements.papier.checked };
        if (idx != null && noteId) note.lignes[idx] = line; else note.lignes.push(line);
        if (fac && S.docs[fac] && !S.docs[fac].ndf) await write('docs', fac, Object.assign({}, S.docs[fac], { ndf: nid }));
        const ok = await write('ndf', nid, note);
        if (ok) { toast(ligneOk(line) ? 'Dépense enregistrée' : 'Dépense enregistrée, facture à ajouter'); ui.ndfOpen = nid; ui.view = 'frais'; saveUI(); }
        return ok !== false;
      }, idx != null ? async () => { const note = Object.assign({}, n); note.lignes = n.lignes.filter((_, i) => i !== idx); await write('ndf', noteId, note); } : null);
    const box = f.querySelector('#facBox');
    const showBox = () => { const sel = f.elements.facExist && f.elements.facExist.value; const d = newFile ? { title: newFile.name, size: newFile.size } : sel ? S.docs[sel] : cur; box.innerHTML = d ? '<div class="facok">✓ ' + esc(d.title || d.fileName) + (d.size ? ' · ' + esc(fmtSize(d.size)) : '') + '</div>' : '<div class="facno">Aucune facture jointe</div>'; };
    f.querySelector('#facUp').onclick = async () => { const file = await pickFile(); if (file) { if (!guessType(file)) return toast('Format non pris en charge : PDF, JPG ou PNG', true); newFile = file; if (f.elements.facExist) f.elements.facExist.value = ''; showBox(); } };
    if (f.elements.facExist) f.elements.facExist.onchange = () => { newFile = null; showBox(); };
    getAssets().then(a => { if (!a) f.querySelector('#facUp').hidden = true; });
    showBox();
  }

  // ---------- Vue Docs ----------
  function vDocs() {
    const all = arr(S.docs || {}).sort((a, b) => ((b.date || '') + b.createdAt) < ((a.date || '') + a.createdAt) ? -1 : 1);
    const k = ui.docFilter || 'all', q = (ui.docQ || '').toLowerCase();
    // Notes de frais dont le PDF n'existe pas encore : affichées aussi, pour ne pas avoir l'air perdues
    const notesSans = arr(S.ndf || {}).filter(n => !(n.pdf && S.docs[n.pdf])).sort((a, b) => (b.mois + (b.date || '')) < (a.mois + (a.date || '')) ? -1 : 1);
    const list = all.filter(d => (k === 'all' || d.kind === k) && (!q || (d.title + ' ' + (d.fileName || '')).toLowerCase().includes(q)));
    const chip = (kk, l) => '<button class="chip ' + (k === kk ? 'on' : '') + '" data-act="docF" data-k="' + esc(kk) + '">' + l + ' <small>' + (kk === 'all' ? all.length : all.filter(d => d.kind === kk).length + (kk === 'ndf' ? notesSans.length : 0)) + '</small></button>';
    let html = '<div class="chips">' + chip('all', 'Tout') + chip('facture', 'Factures') + chip('ndf', 'Notes de frais') + chip('conge', 'Congés') + chip('bulletin', 'Bulletins') + chip('autre', 'Autres') + '</div>';
    html += '<div class="g2" style="align-items:end"><label class="fld" style="margin:0"><span>Rechercher</span><input data-act="docQ" value="' + esc(ui.docQ || '') + '" placeholder="facture, congé…"></label><button class="btn" data-act="docAdd">+ Ajouter</button></div>';
    // congés sans demande
    const sans = arr(S.conges).filter(c => (c.kind === 'cp' || c.kind === 'special') && !(c.demande && S.docs[c.demande])).sort((a, b) => a.from < b.from ? -1 : 1);
    if (sans.length && (k === 'all' || k === 'conge')) html += '<section class="card sug"><div class="ct">Congés sans demande signée</div>' + sans.map(c => '<button class="row" data-edit="conges" data-id="' + esc(c.id) + '"><span class="tag t-cg">' + esc(kindLabel[c.kind]) + '</span><span class="rm"><b>' + esc(dFr(c.from)) + (c.to && c.to !== c.from ? ' → ' + esc(dFr(c.to)) : '') + '</b><small>Générer ou joindre la demande</small></span></button>').join('') + '</section>';
    html += '<div class="muted small">' + list.length + ' document' + (list.length > 1 ? 's' : '') + '</div>';
    for (const d of list) {
      const link = d.kind === 'facture' && d.ndf && S.ndf[d.ndf] ? 'Note de ' + moisNom(S.ndf[d.ndf].mois).toLowerCase() : d.kind === 'conge' ? ((d.congeIds || []).length + ' congé' + ((d.congeIds || []).length > 1 ? 's' : '') + ' lié' + ((d.congeIds || []).length > 1 ? 's' : '')) : '';
      html += '<button class="row" data-act="docOpen" data-k="' + esc(d.id) + '"><span class="tag ' + ({ facture: 't-hs', ndf: 't-pr', conge: 't-cg', bulletin: 't-astreinte' }[d.kind] || 't-oth') + '">' + esc(KIND[d.kind] || 'Autre') + '</span><span class="rm"><b>' + esc(d.title || d.fileName) + '</b><small>' + esc(dFr(d.date)) + (d.size ? ' · ' + esc(fmtSize(d.size)) : '') + (link ? ' · ' + esc(link) : '') + '</small></span><span class="rv">' + ((d.contentType || '').includes('pdf') ? 'PDF' : 'Image') + '</span></button>';
    }
    if (k === 'ndf') {
      const vis = notesSans.filter(n => !q || ('note de frais ' + moisNom(n.mois) + ' ' + n.mois.slice(0, 4)).toLowerCase().includes(q));
      if (vis.length) html += '<p style="margin:18px 0 4px"><b>Sans PDF pour l\'instant</b></p>' + vis.map(n => '<button class="row" data-act="docNote" data-k="' + esc(n.id) + '"><span class="tag t-oth">Note de frais</span><span class="rm"><b>' + esc(moisNom(n.mois) + ' ' + n.mois.slice(0, 4)) + '</b><small>' + esc(dFr(n.date)) + ' · <span>PDF pas encore créé</span></small></span><span class="rv">' + esc(eur(noteTotal(n)) + ' €') + '</span></button>').join('');
    }
    return html;
  }
  async function notePdfAjout(id) {
    const n = S.ndf[id], file = await pickFile(); if (!n || !file) return;
    toast('Envoi du fichier…');
    const did = await uploadDoc(file, { kind: 'ndf', title: 'Note de frais ' + moisNom(n.mois).toLowerCase() + ' ' + n.mois.slice(0, 4), date: n.date || n.mois + '-01', ndf: id, importe: true });
    const o = Object.assign({}, S.ndf[id], { pdf: did }); delete o.id; await write('ndf', id, o); toast('PDF ajouté à la note');
  }
  function openDoc(id) {
    const d = S.docs[id]; if (!d) return;
    const f = openSheet(KIND[d.kind] || 'Document',
      '<div class="btns"><button type="button" class="btn pri" id="docView">Ouvrir</button><button type="button" class="btn" id="docDl">Télécharger</button></div>' +
      fld('Titre', '<input name="title" value="' + esc(d.title) + '">') +
      '<div class="g2">' + fld('Date', '<input type="date" name="date" value="' + esc(d.date) + '">') + fld('Type', '<select name="kind">' + Object.entries(KIND).map(([k, v]) => '<option value="' + esc(k) + '"' + (d.kind === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>') + '</div>' +
      '<div class="muted small">' + esc(d.fileName || '') + (d.size ? ' · ' + esc(fmtSize(d.size)) : '') + '</div>',
      async form => { const ok = await write('docs', id, Object.assign({}, d, { title: fv(form, 'title'), date: fv(form, 'date'), kind: fv(form, 'kind') })); if (ok) toast('Document mis à jour'); return ok !== false; },
      async () => {
        for (const n of arr(S.ndf || {})) if ((n.lignes || []).some(l => l.facture === id) || n.pdf === id) { const nn = Object.assign({}, n, { lignes: (n.lignes || []).map(l => l.facture === id ? Object.assign({}, l, { facture: null }) : l) }); if (nn.pdf === id) delete nn.pdf; await write('ndf', n.id, nn); }
        for (const c of arr(S.conges)) if (c.demande === id) { const cc = Object.assign({}, c); delete cc.demande; delete cc.id; await write('conges', c.id, cc); }
        await write('docs', id, null);
        try { const as = await getAssets(); if (as) await as.delete(d.asset); } catch (e) { }
        toast('Document supprimé');
      });
    f.querySelector('#docView').onclick = () => openViewer({ docId: id });
    f.querySelector('#docDl').onclick = () => dlDoc(d);
  }
  async function addDoc() {
    const file = await pickFile(); if (!file) return;
    const kind = ui.docFilter && ui.docFilter !== 'all' ? ui.docFilter : 'autre';
    if (kind === 'bulletin') { try { const mm = await importBulletin(file, ''); if (mm) render(); } catch (e) { toast(e.message, true); } return; }
    try { toast('Envoi du fichier…'); const id = await uploadDoc(file, { kind, title: file.name.replace(/\.[^.]+$/, '') }); toast('Document ajouté'); openDoc(id); } catch (e) { toast(e.message, true); }
  }

  // ---------- Actions Frais / Docs ----------
  async function fraisAction(a, k, t) {
    const id = ui.ndfOpen, n = id && S.ndf[id];
    try {
      if (a === 'ndfAdd') formLigne(null, null);
      else if (a === 'aboAdd') { const ab = (cfg().abos || []).find(x => x.label === k); const due = abosDus().find(x => x.label === k); formLigne(null, null, { cat: 'autre', nature: ab.label, montant: ab.montant, date: due ? due.date : L.todayISO() }); }
      else if (a === 'ndfOpen') { ui.ndfOpen = k; render(); $('#view').scrollTop = 0; }
      else if (a === 'ndfBack') { ui.ndfOpen = null; render(); }
      else if (a === 'lgAdd') formLigne(id, null, { date: L.payMonth(L.todayISO(), cfg()) === n.mois ? L.todayISO() : n.mois + '-01' });
      else if (a === 'lgEdit') formLigne(id, +k);
      else if (a === 'lgFac') {
        const file = await pickFile(); if (!file) return;
        toast('Envoi de la facture…'); const l = n.lignes[+k];
        const fac = await uploadDoc(file, { kind: 'facture', title: l.nature, date: l.date, montant: l.montant, ndf: id });
        const note = Object.assign({}, n, { lignes: n.lignes.map((x, i) => i === +k ? Object.assign({}, x, { facture: fac }) : x) });
        await write('ndf', id, note); toast('Facture ajoutée');
      }
      else if (a === 'ndfPdf') {
        const gen = async sig => { try {
        toast('Préparation du PDF…');
        const bytes = await buildNdfPdf(n, true, sig);
        openViewer({ bytes, contentType: 'application/pdf', title: 'Note de frais ' + moisNom(n.mois).toLowerCase() + ' ' + n.mois.slice(0, 4), fileName: ndfName(n, 'pdf') });
        try { // copie archivée dans Docs
          const as = await getAssets();
          if (as && !(n.pdf && S.docs[n.pdf] && S.docs[n.pdf].importe)) { // jamais à la place de l'original ajouté à la main
            const old = n.pdf && S.docs[n.pdf];
            const r = await as.upload(new Blob([bytes], { type: 'application/pdf' }), { type: 'application/pdf' });
            const did = n.pdf && old ? n.pdf : newId('d');
            await write('docs', did, { kind: 'ndf', title: 'Note de frais ' + moisNom(n.mois).toLowerCase() + ' ' + n.mois.slice(0, 4), date: n.date || n.mois + '-01', asset: r.id, contentType: 'application/pdf', size: r.sizeBytes, fileName: ndfName(n, 'pdf'), createdAt: new Date().toISOString(), ndf: id });
            if (old && old.asset !== r.id) try { await as.delete(old.asset); } catch (e) { }
            if (n.pdf !== did) await write('ndf', id, Object.assign({}, S.ndf[id], { pdf: did }));
          }
        } catch (e) { }
        } catch (e) { toast(e.message || String(e), true); } };
        if (MOD && MOD.ndf && !MOD.ndf.signature.w) await gen(null); // modèle sans case de signature
        else sigPad(gen, { titre: 'Signer la note de frais', aide: 'Signe avec le doigt dans le cadre. La signature est placée dans la case de signature du salarié et n\'est pas conservée à part.' });
      }
      else if (a === 'ndfXlsx') { toast('Préparation du fichier Excel…'); await saveBytes(ndfName(n, 'xlsx'), await buildNdfXlsx(n), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
      else if (a === 'ndfOds') { if (MOD && MOD.ndf && MOD.ndf.ods) await saveBytes(ndfName(n, 'ods'), modNdfOds(n), 'application/vnd.oasis.opendocument.spreadsheet'); }
      else if (a === 'ndfRem') {
        const miss = noteMissing(n);
        if (miss && !(await ask(miss + ' dépense' + (miss > 1 ? 's' : '') + ' sans facture. Marquer quand même la note comme remise ?', 'Marquer remise'))) return;
        await write('ndf', id, Object.assign({}, n, { statut: 'remise', remise: L.todayISO() })); toast('Note marquée comme remise');
      }
      else if (a === 'ndfUnrem') { const nn = Object.assign({}, n, { statut: 'brouillon' }); delete nn.remise; delete nn.id; await write('ndf', id, nn); }
      else if (a === 'ndfDel') { if (await ask('Supprimer cette note de frais ? Les factures restent dans Docs.', 'Supprimer')) { await write('ndf', id, null); ui.ndfOpen = null; render(); } }
      else if (a === 'docF') { ui.docFilter = k; render(); }
      else if (a === 'docNote') { ui.view = 'frais'; ui.ndfOpen = k; saveUI(); render(); $('#view').scrollTop = 0; }
      else if (a === 'ndfImp') await notePdfAjout(id);
      else if (a === 'bulDl') { const d = S.docs[k]; if (d) dlDoc(d); }
      else if (a === 'bulAll') { ui.view = 'docs'; ui.docFilter = 'bulletin'; ui.docQ = ''; saveUI(); render(); $('#view').scrollTop = 0; }
      else if (a === 'docOpen') openDoc(k);
      else if (a === 'docAdd') addDoc();
      else return false;
    } catch (e) { toast(e.message || String(e), true); }
    return true;
  }
  function fraisChange(t) {
    if (t.dataset.nf && ui.ndfOpen) { const n = S.ndf[ui.ndfOpen]; const nn = Object.assign({}, n, { [t.dataset.nf]: t.value }); delete nn.id; write('ndf', ui.ndfOpen, nn); return true; }
    if (t.dataset.act === 'docQ') { ui.docQ = t.value; render(); return true; }
    return false;
  }

  // ---------- Interactions ----------
  // ===================== Pointage, rappels, collage d'interventions =====================
  const NOTIF_DEF = { pointage: true, astreinte: true, astreinteWE: true, bulletin: true, finMois: true, hsDaily: true };
  const HOR_DEF = { arrivee: '09:30', pause: '12:00', reprise: '14:00', depart: '18:00', soir: '19:30' };
  const notifOn = k => Object.assign({}, NOTIF_DEF, cfg().notif || {})[k] !== false;
  const hor = () => Object.assign({}, HOR_DEF, cfg().horaires || {});
  const jourMin = () => Math.round((+cfg().jourH || 7) * 60);
  const nowHM = () => { const d = new Date(); return L.pad(d.getHours()) + ':' + L.pad(d.getMinutes()); };
  const PT_LBL = { in: 'Arrivée', pause: 'Pause', wc: 'Pause WC', back: 'Reprise', out: 'Départ' };

  // État et totaux d'une journée de pointage
  function ptCalc(p, live) {
    const ev = (p && p.ev ? p.ev.slice() : []).filter(e => e.t).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
    let st = 'none', since = null, work = 0, pause = 0, wc = 0, nwc = 0, first = null, last = null;
    const add = (s, a, b) => { const d = Math.max(0, L.toMin(b) - L.toMin(a)); if (s === 'work') work += d; else if (s === 'pause') pause += d; else if (s === 'wc') { wc += d; if (!cfg().wcDeduit) work += d; } };
    for (const e of ev) {
      if (since && st !== 'out' && st !== 'none') add(st, since, e.t);
      if (e.k === 'in' || e.k === 'back') { st = 'work'; if (!first) first = e.t; }
      else if (e.k === 'pause') st = 'pause';
      else if (e.k === 'wc') { st = 'wc'; nwc++; }
      else if (e.k === 'out') { st = 'out'; last = e.t; }
      since = e.t;
    }
    if (live && since && st !== 'out' && st !== 'none') add(st, since, nowHM());
    return { ev, st, since, work, pause, wc, nwc, first, last };
  }
  const workDay = iso => { const w = L.dow(iso); return w > 0 && w < 6 && !L.ferie(iso) && !congeOn(iso); };
  function congeOn(iso) { return arr(S.conges).some(c => iso >= c.from && iso <= (c.to || c.from) && !c.demi); }
  async function ptPush(k) {
    const day = L.todayISO(), p = Object.assign({ ev: [] }, (S.pointage || {})[day] || {});
    p.ev = p.ev.concat([{ k, t: nowHM() }]);
    S.pointage = S.pointage || {}; S.pointage[day] = p;
    const ok = await write('pointage', day, p);
    if (ok !== false) toast(PT_LBL[k] + ' pointée à ' + p.ev[p.ev.length - 1].t.replace(':', 'h'));
    render();
  }

  function ptCard() {
    const day = L.todayISO(), p = (S.pointage || {})[day], c = ptCalc(p, true), h = hor();
    const big = (k, lab, cls) => '<button class="btn ptb ' + (cls || '') + '" data-act="pt" data-k="' + esc(k) + '">' + esc(lab) + '</button>';
    let state = '', btns = '';
    if (c.st === 'none') { state = 'Pas encore pointé aujourd\'hui'; btns = big('in', 'Arrivée', 'pri'); }
    else if (c.st === 'work') { state = 'Au travail depuis ' + c.since.replace(':', 'h'); btns = big('pause', 'Pause') + big('wc', 'WC') + big('out', 'Départ', 'pri'); }
    else if (c.st === 'pause' || c.st === 'wc') { state = (c.st === 'wc' ? 'Pause WC' : 'En pause') + ' depuis ' + c.since.replace(':', 'h') + ' (' + L.fmtMin(L.toMin(nowHM()) - L.toMin(c.since)) + ')'; btns = big('back', 'Reprise', 'pri'); }
    else { state = 'Journée terminée à ' + c.last.replace(':', 'h'); btns = big('back', 'Je reprends'); }
    const tl = c.ev.length ? '<div class="ptl">' + c.ev.map(e => '<span class="pte pt-' + esc(e.k) + '">' + esc(e.t.replace(':', 'h')) + ' ' + esc(PT_LBL[e.k] || e.k) + '</span>').join('') + '</div>' : '';
    const sug = overChoiceHTML(dayBal(day));
    return '<section class="card pt"><div class="ct">Pointage · aujourd\'hui<span class="ctr"><button class="lnk" data-act="ptEdit" data-k="' + esc(day) + '">Modifier</button><button class="lnk" data-act="ptHist">Historique</button></span></div>' +
      '<div class="pts">' + esc(state) + '</div><div class="ptbs">' + btns + '</div>' + tl +
      (c.ev.length ? '<div class="grid3 ptt">' + stat('Travaillé', L.fmtMin(c.work)) + stat('Pauses', L.fmtMin(c.pause)) + stat('WC', L.fmtMin(c.wc), c.nwc ? c.nwc + ' fois' : '') + '</div>' : '') + sug + soldeLine() + '</section>';
  }

  function ptEdit(day) {
    const p = (S.pointage || {})[day] || { ev: [] };
    const opts = v => Object.keys(PT_LBL).map(k => '<option value="' + esc(k) + '"' + (k === v ? ' selected' : '') + '>' + esc(PT_LBL[k]) + '</option>').join('');
    const rowsH = ev => ev.map((e, i) => '<div class="pl"><select name="k' + esc(i) + '">' + opts(e.k) + '</select><input type="time" name="t' + esc(i) + '" value="' + esc(e.t) + '"><button type="button" class="x" data-rm="' + esc(i) + '" aria-label="Retirer">×</button></div>').join('');
    const f = openSheet('Pointage du ' + L.dayMonth(day),
      fld('Date', '<input type="date" name="date" value="' + esc(day) + '">') +
      '<div class="fld"><span>Pointages</span><div id="ptRows">' + rowsH(p.ev.length ? p.ev : [{ k: 'in', t: '' }]) + '</div><button type="button" class="btn sm" id="ptAdd">+ Ajouter un pointage</button></div>' +
      fld('Note', '<input name="note" value="' + esc(p.note || '') + '">'),
      async form => {
        const ev = []; for (let i = 0; i < 40; i++) { if (!form.elements['k' + i]) break; const t = form.elements['t' + i].value; if (t) ev.push({ k: form.elements['k' + i].value, t }); }
        const d2 = fv(form, 'date') || day; const obj = Object.assign({}, p, { ev, note: fv(form, 'note') }); delete obj.id;
        if (d2 !== day && (S.pointage || {})[day]) await write('pointage', day, null);
        const ok = await write('pointage', d2, obj); if (ok) toast('Pointage enregistré'); return ok !== false;
      }, (S.pointage || {})[day] ? () => write('pointage', day, null) : null);
    const read = () => { const ev = []; for (let i = 0; i < 40; i++) { if (!f.elements['k' + i]) break; ev.push({ k: f.elements['k' + i].value, t: f.elements['t' + i].value }); } return ev; };
    f.querySelector('#ptAdd').onclick = () => { const ev = read(); ev.push({ k: 'out', t: '' }); f.querySelector('#ptRows').innerHTML = rowsH(ev); };
    f.querySelector('#ptRows').onclick = ev => { const b = ev.target.closest('[data-rm]'); if (!b) return; const e = read(); e.splice(+b.dataset.rm, 1); f.querySelector('#ptRows').innerHTML = rowsH(e.length ? e : [{ k: 'in', t: '' }]); };
  }

  function ptHist() {
    const days = Object.keys(S.pointage || {}).sort().reverse().slice(0, 62);
    let wk = 0; const ws = L.weekStart(L.todayISO());
    for (const d of days) if (d >= ws) wk += ptCalc(S.pointage[d], d === L.todayISO()).work;
    const body = '<div class="muted small">Cette semaine : ' + esc(L.fmtMin(wk)) + ' travaillées</div>' + (days.length ? days.map(d => {
      const c = ptCalc(S.pointage[d], d === L.todayISO());
      return '<button type="button" class="row" data-ptday="' + esc(d) + '"><span class="rm"><b>' + esc(L.JOURS[L.dow(d)] + ' ' + L.dayMonth(d)) + '</b><small>' + esc((c.first || '–').replace(':', 'h') + ' → ' + (c.last || '…').replace(':', 'h') + ' · pauses ' + L.fmtMin(c.pause) + (c.wc ? ' · WC ' + L.fmtMin(c.wc) : '')) + '</small></span><span class="rv"><b>' + esc(L.fmtMin(c.work)) + '</b>' + (c.st === 'out' ? (b => '<small class="' + (b.eff < 0 ? 'neg' : b.eff > 0 ? 'pos' : '') + '">' + esc(sgn(b.eff)) + '</small>')(dayBal(d)) : '') + '</span></button>';
    }).join('') : '<p class="muted">Aucun pointage pour l\'instant.</p>');
    const f = openSheet('Historique du pointage', body, async () => true);
    f.querySelector('button[value=save]').hidden = true;
    f.onclick = ev => { const b = ev.target.closest('[data-ptday]'); if (b) { closeSheet(); openDay(b.dataset.ptday); } };
  }

  // ---------- Rappels dans l'appli ----------
  const dismissed = k => { try { return localStorage.getItem('ocx-' + k) === L.todayISO(); } catch (e) { return false; } };
  function nthWorkday(m, n) { let d = m + '-01', c = 0; for (let i = 0; i < 31; i++) { if (L.dow(d) > 0 && L.dow(d) < 6 && !L.ferie(d)) { c++; if (c === n) return d; } d = L.addDays(d, 1); } return d; }
  function reminders() {
    const out = [], t = L.todayISO(), now = nowHM(), h = hor(), c = cfg();
    const p = ptCalc((S.pointage || {})[t], true);
    const { dayMap } = derived();
    if (notifOn('pointage') && workDay(t)) {
      if (p.st === 'none' && now >= h.arrivee) out.push(['pt-in', 'Tu n\'as pas encore pointé ton arrivée.', '<button class="btn sm pri" data-act="pt" data-k="in">Arrivée</button>']);
      else if (p.st === 'work' && now >= h.depart && L.toMin(now) - L.toMin(h.depart) >= 30) out.push(['pt-out', 'Pense à pointer ton départ.', '<button class="btn sm pri" data-act="pt" data-k="out">Départ</button>']);
      else if (p.st === 'pause' && L.toMin(now) - L.toMin(p.since) >= 150) out.push(['pt-back', 'Toujours en pause ? Pense à pointer ta reprise.', '<button class="btn sm pri" data-act="pt" data-k="back">Reprise</button>']);
    }
    if (notifOn('astreinte') && dayMap[t] === c.moi && (workDay(t) || notifOn('astreinteWE'))) out.push(['ast', '📞 C\'est toi qui as le téléphone d\'astreinte aujourd\'hui.', '']);
    if (notifOn('bulletin')) {
      const pm = L.addMonths(L.monthOf(t), -1), b = S.bulletins[pm];
      if (t >= nthWorkday(L.monthOf(t), +c.bulletinJour || 5) && (!b || b.netPaye == null || b.netPaye === '')) out.push(['bul', 'Ton bulletin de ' + L.monthLabel(pm) + ' devrait être arrivé : importe-le.', '<button class="btn sm pri" data-act="editBul" data-k="' + esc(pm) + '">Importer</button>']);
    }
    if (notifOn('finMois')) {
      const end = L.addDays(L.addMonths(L.monthOf(t), 1) + '-01', -1);
      if ((new Date(end) - new Date(t)) / 864e5 <= 5) out.push(['fin', 'Fin du mois : des notes de frais ou des congés à saisir ?', '<button class="btn sm" data-act="goFrais">Frais</button><button class="btn sm" data-act="newForm" data-k="conge">Congé</button>']);
    }
    if (notifOn('hsDaily') && now >= h.soir && (workDay(t) || dayMap[t] === c.moi)) {
      const has = arr(S.entries).some(e => e.date === t);
      if (!has) out.push(['hs', 'Des heures sup ou une intervention d\'astreinte aujourd\'hui ?', '<button class="btn sm" data-act="newForm" data-k="hs">+ Heure sup</button><button class="btn sm" data-act="newForm" data-k="astreinte">+ Intervention</button>']);
    }
    return out.filter(r => !dismissed(r[0]));
  }
  function remindersHTML() {
    const r = reminders(); if (!r.length) return '';
    return r.map(([k, msg, btns]) => '<section class="card rmd"><button class="x" data-act="rmdX" data-k="' + esc(k) + '" aria-label="Masquer">×</button><div>' + esc(msg) + '</div>' + (btns ? '<div class="btns">' + btns + '</div>' : '') + '</section>').join('');
  }

  // ---------- Fichier agenda (.ics) ----------
  function buildICS() {
    const c = cfg(), h = hor(), td = L.todayISO(), L2 = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Overclock//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Overclock'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const dt = (d, hm) => d.replace(/-/g, '') + 'T' + hm.replace(':', '') + '00';
    const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const ev = (uid, d, hm, title, rrule, extra) => {
      title = t(title);
      L2.push('BEGIN:VEVENT', 'UID:' + uid + '@overclock', 'DTSTAMP:' + stamp, 'DTSTART:' + dt(d, hm), 'DURATION:PT5M', 'SUMMARY:' + icsEsc(title), 'TRANSP:TRANSPARENT');
      if (rrule) L2.push('RRULE:' + rrule); if (extra) L2.push(...extra);
      L2.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    };
    // jours fériés exclus des rappels de semaine
    const ex = []; for (let y = +td.slice(0, 4); y <= +td.slice(0, 4) + 2; y++) for (const d of Object.keys(L.feries(y))) if (d >= td && L.dow(d) > 0 && L.dow(d) < 6) ex.push(d);
    const start = td, wk = 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
    const exd = hm => ex.length ? ['EXDATE:' + ex.map(d => dt(d, hm)).join(',')] : null;
    let n = 0;
    if (notifOn('pointage')) {
      for (const [k, hm, lab] of [['in', h.arrivee, 'Pointer ton arrivée'], ['pause', h.pause, 'Pointer ta pause'], ['back', h.reprise, 'Pointer ta reprise'], ['out', h.depart, 'Pointer ton départ']]) { ev('pt-' + k, start, hm, '⏱ ' + lab, wk, exd(hm)); n++; }
    }
    if (notifOn('hsDaily')) { ev('hs-daily', start, h.soir, 'Heures sup ou intervention d\'astreinte aujourd\'hui ?', wk, exd(h.soir)); n++; }
    if (notifOn('bulletin')) { ev('bulletin', start, '10:00', 'Importer ton bulletin de paie dans Overclock', 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=' + (+c.bulletinJour || 5)); n++; }
    if (notifOn('finMois')) { ev('fin-mois', start, '10:00', 'Fin du mois : notes de frais et congés à saisir ?', 'FREQ=MONTHLY;BYMONTHDAY=-5'); n++; }
    if (notifOn('astreinte')) {
      const { dayMap } = derived(); const lim = L.addDays(td, 200);
      for (const d of Object.keys(dayMap).sort()) if (d >= td && d <= lim && dayMap[d] === c.moi && (notifOn('astreinteWE') || (L.dow(d) > 0 && L.dow(d) < 6))) { ev('ast-' + d, d, '08:30', '📞 Astreinte : c\'est toi aujourd\'hui', null); n++; }
    }
    L2.push('END:VCALENDAR');
    return { text: L2.join('\r\n') + '\r\n', n };
  }
  async function downloadICS() {
    const { text, n } = buildICS();
    if (!n) return toast('Tous les rappels sont désactivés', true);
    await offerFile('overclock-rappels.ics', text, 'text/calendar');
  }

  function notifCard() {
    const c = cfg(), h = hor(), n = Object.assign({}, NOTIF_DEF, c.notif || {});
    const tg = (k, lab, sub) => '<label class="tgl"><input type="checkbox" data-notif="' + esc(k) + '"' + (n[k] ? ' checked' : '') + '><span><b>' + esc(lab) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></label>';
    const tm = (k, lab) => '<label class="fld"><span>' + esc(lab) + '</span><input type="time" data-hor="' + esc(k) + '" value="' + esc(h[k]) + '"></label>';
    return '<section class="card"><div class="ct">Pointage et rappels</div>' +
      '<label class="tgl"><input type="checkbox" data-wcded="1"' + (cfg().wcDeduit ? ' checked' : '') + '><span><b>Déduire les pauses WC du temps travaillé</b><small>Désactivé par défaut : un passage aux toilettes n\'est pas une pause et reste du temps de travail. Les pauses WC restent affichées à part.</small></span></label>' +
      tg('pointage', 'Pointage', 'Arrivée, pause, reprise et départ') +
      tg('astreinte', 'Astreinte du jour', 'Quand c\'est toi qui as le téléphone') + tg('astreinteWE', 'Astreinte le week-end aussi', '') +
      tg('hsDaily', 'Heures sup et interventions', 'Chaque soir, si rien n\'est saisi') +
      tg('bulletin', 'Bulletin de paie', 'Vers le ' + (+c.bulletinJour || 5) + 'e jour ouvré du mois') +
      tg('finMois', 'Fin du mois', 'Notes de frais et congés, 5 jours avant la fin du mois') +
      '<div class="g2">' + tm('arrivee', 'Arrivée') + tm('pause', 'Pause') + '</div><div class="g2">' + tm('reprise', 'Reprise') + tm('depart', 'Départ') + '</div>' +
      '<div class="g2">' + tm('soir', 'Rappel du soir') + '<label class="fld"><span>Journée de travail (h)</span><input type="number" step="0.25" data-cfg="jourH" value="' + esc(c.jourH || 7) + '"></label></div>' +
      '<label class="fld"><span>Bulletin : jour ouvré du mois</span><input type="number" min="1" max="15" data-cfg="bulletinJour" value="' + esc(c.bulletinJour || 5) + '"></label>' +
      (NAT ? nativeNotifHTML() : '<div style="margin-bottom:14px">' + pushHTML() + '</div><button class="btn" data-act="ics">Télécharger mes rappels (agenda .ics)</button>' +
      '<p class="muted small">Ouvre le fichier sur ton téléphone et ajoute-le à un calendrier dédié « Overclock » : les rappels sonnent même appli fermée. Après un changement de réglage, supprime ce calendrier et réimporte le fichier. Dans l\'appli, les rappels s\'affichent aussi en haut de l\'accueil.</p>') + '</section>';
  }

  // ---------- Coller des interventions d'astreinte ----------
  function parseInterventions(txt) {
    const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean); if (!lines.length) return [];
    const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : null;
    const split = l => sep ? l.split(sep).map(x => x.trim()) : l.split(/\s{2,}/).map(x => x.trim());
    const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let head = null; const first = split(lines[0]).map(norm);
    if (first.some(x => /^date/.test(x)) && first.some(x => /debut|fin|heure|temps|compt/.test(x))) { head = first; lines.shift(); }
    const col = re => head ? head.findIndex(h => re.test(h)) : -1;
    const H = head ? { date: col(/^date/), deb: col(/debut|start/), fin: col(/^fin|heure fin|end/), eff: col(/effectif|temps reel|temps passe|reel/), compt: col(/compt/), client: col(/client|site/), contact: col(/contact/), tel: col(/tel/), coll: col(/collegue/), collH: col(/ses heures/), desc: col(/desc|detail|probleme|intervention/), statut: col(/statut/), prio: col(/priorit/) } : null;
    const toISO = s => { let m; if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + L.pad(+m[2]) + '-' + L.pad(+m[1]); if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[0]; return null; };
    const toHM = s => { const m = s && s.match(/^(\d{1,2})[:hH](\d{2})?$/); return m ? L.pad(+m[1]) + ':' + (m[2] || '00') : null; };
    const out = [];
    for (const l of lines) {
      const c = split(l); let r = { date: null, deb: null, fin: null, eff: null, compt: null, client: '', contact: '', tel: '', coll: '', collH: '', desc: '', statut: 'Terminé', prio: 'Moyen' };
      if (H) {
        const g = k => H[k] >= 0 ? (c[H[k]] || '') : '';
        r.date = toISO(g('date')); r.deb = toHM(g('deb')); r.fin = toHM(g('fin')); r.eff = parseDur(g('eff')); const cp = g('compt'); r.compt = cp ? (parseDur(cp) ?? null) : null;
        Object.assign(r, { client: g('client'), contact: g('contact'), tel: g('tel'), coll: g('coll'), collH: g('collH'), desc: g('desc'), statut: g('statut') || 'Terminé', prio: g('prio') || 'Moyen' });
      } else {
        const rest = [];
        for (const x of c) {
          if (!r.date && toISO(x)) r.date = toISO(x);
          else if (!r.deb && toHM(x)) r.deb = toHM(x);
          else if (!r.fin && toHM(x)) r.fin = toHM(x);
          else if (r.eff == null && /^\d+\s*(h|min)/i.test(x)) r.eff = parseDur(x);
          else if (r.compt == null && /^\d+([.,]\d+)?$/.test(x)) r.compt = parseDur(x);
          else rest.push(x);
        }
        rest.sort((a, b) => b.length - a.length); r.desc = rest.shift() || ''; r.client = rest.join(' · ');
      }
      if (!r.date) continue;
      const pl = r.deb ? [[r.deb, r.fin || '']] : [];
      const eff = r.eff ?? (r.deb && r.fin ? L.plagesMin(pl) : null);
      const compt = r.compt ?? (eff ? Math.max(60, Math.ceil(eff / 60) * 60) : null);
      if (!compt) continue;
      out.push({ type: 'astreinte', date: r.date, plages: pl, effMin: eff, duree: compt, statut: r.statut, prio: r.prio, client: r.client, contact: r.contact, tel: r.tel, collegue: r.coll, collH: r.collH, desc: r.desc, paie: L.monthOf(r.date), source: 'collage' });
    }
    return out;
  }
  function openPaste() {
    const f = openSheet('Coller des interventions d\'astreinte',
      '<p class="muted small">Copie les lignes depuis ton tableur (Excel, Sheets…) et colle-les ici, avec ou sans la ligne de titres. Colonnes reconnues : date, heure de début, heure de fin, temps réel, heures comptées, client, contact, téléphone, collègue, description, statut, priorité. Sans titres : la date, les deux heures et la durée sont détectées toutes seules.</p>' +
      '<textarea name="txt" rows="8" placeholder="Date&#9;Début&#9;Fin&#9;Temps réel&#9;Heures comptées&#9;Client&#9;Description"></textarea><div id="pvw"></div>',
      async form => {
        const rows = parseInterventions(fv(form, 'txt')); if (!rows.length) { toast('Aucune ligne reconnue', true); return false; }
        if (!await ask('Importer ' + rows.length + ' intervention' + (rows.length > 1 ? 's' : '') + ' ?', 'Importer')) return false;
        let n = 0; for (const r of rows) { const ok = await write('entries', newId('a'), r); if (ok !== false) n++; }
        toast(n + ' intervention' + (n > 1 ? 's' : '') + ' importée' + (n > 1 ? 's' : '')); return true;
      });
    const pv = () => { const rows = parseInterventions(f.elements.txt.value); f.querySelector('#pvw').innerHTML = rows.length ? '<div class="muted small">' + rows.length + ' ligne' + (rows.length > 1 ? 's' : '') + ' reconnue' + (rows.length > 1 ? 's' : '') + '</div>' + rows.slice(0, 8).map(r => '<div class="row"><span class="rm"><b>' + esc(L.dayMonth(r.date) + ' ' + (r.plages[0] ? L.fmtPlage(r.plages[0]) : '')) + '</b><small>' + esc((r.client ? r.client + ' · ' : '') + (r.desc || '').slice(0, 80)) + '</small></span><span class="rv"><b>' + esc(L.fmtMin(r.duree)) + '</b><small>' + esc(r.effMin ? 'réel ' + L.fmtMin(r.effMin) : '') + '</small></span></div>').join('') : ''; };
    f.elements.txt.addEventListener('input', pv);
  }

  // ===================== Arrêt des comptes =====================
  const moisT = m => L.MOIS[+m.slice(5) - 1];
  // Dépenses des notes pas encore remises, datées après l'arrêt : à déplacer vers la note du mois suivant
  function fraisApres(m, date) { const out = []; for (const n of arr(S.ndf || {})) if (n.mois === m && n.statut !== 'remise') (n.lignes || []).forEach(l => { if (l.date > date) out.push({ note: n.id, l }); }); return out; }
  function cloImpact(m, date, prime) {
    const c = Object.assign({}, cfg(), { clotures: Object.assign({}, cfg().clotures || {}, { [m]: { date, prime } }) }), es = arr(S.entries).filter(e => L.monthOf(e.date) === m && e.date > date && L.payOf(e, c) !== m);
    const dm = L.planningDays(arr(S.planning)), me = cfg().moi, js = !prime ? [] : Object.keys(dm).filter(d => dm[d] === me && L.monthOf(d) === m && d > date);
    return { es, min: es.reduce((s, e) => s + (+e.duree || 0), 0), js, pr: js.reduce((s, d) => s + L.primeUnits(d, c) * (c.primeJour ?? 10), 0), fr: fraisApres(m, date) };
  }
  const impactHTML = (x, sansFrais) => '<div class="row"><span class="rm">' + esc('Heures sup et astreintes') + '</span><span class="rv">' + esc(x.es.length ? L.fmtMin(x.min) : '–') + '</span></div>' +
    '<div class="row"><span class="rm">' + esc('Prime d\'astreinte') + '</span><span class="rv">' + esc(x.js.length ? L.fmtEur(x.pr) : 'reste sur ce mois') + (x.js.length ? '<small>' + esc(x.js.length + ' j') + '</small>' : '') + '</span></div>' +
    (sansFrais ? '' : '<div class="row"><span class="rm">' + esc('Dépenses en note de frais') + '</span><span class="rv">' + esc(x.fr.length ? L.fmtEur(x.fr.reduce((s, f) => s + (+f.l.montant || 0), 0)) : '–') + '</span></div>');
  function cloCard(m) {
    const c = L.cloture(cfg(), m), P = L.payPeriod(m, cfg()), next = L.addMonths(m, 1);
    const from = P.from ? '<p class="small muted">' + esc('Ce mois reprend aussi ce qui date d\'après l\'arrêt précédent, depuis le ' + L.dayMonth(P.from) + '.') + '</p>' : '';
    if (!c) return '<section class="card"><div class="ct">Comptes du mois<span class="ctr"><span>Ouverts</span></span></div>' + from + '<p class="small muted">' + esc('Si la comptabilité s\'arrête avant la fin du mois, indique le dernier jour compté : la suite passera sur la paie suivante.') + '</p><div class="btns"><button class="btn sm" data-act="clo" data-k="' + m + '">Arrêter les comptes</button></div></section>';
    return '<section class="card"><div class="ct">Comptes du mois<span class="ctr"><b>' + esc('Arrêtés au ' + L.dayMonth(c.date)) + '</b></span></div>' + from + '<p class="small">' + esc('Reporté sur la paie de ' + L.monthLabel(next) + ' :') + '</p>' + impactHTML(cloImpact(m, c.date, c.prime), !fraisApres(m, c.date).length) +
      (fraisApres(m, c.date).length ? '<div class="btns"><button class="btn sm" data-act="cloFrais" data-k="' + m + '">Déplacer les dépenses</button></div>' : '') +
      '<div class="btns" style="margin-top:10px"><button class="btn sm" data-act="cloVoir" data-k="' + next + '">Voir le mois suivant</button><button class="btn sm" data-act="clo" data-k="' + m + '">Modifier</button><button class="btn sm" data-act="cloDel" data-k="' + m + '">Rouvrir</button></div></section>';
  }
  function cloForm(m) {
    const c = L.cloture(cfg(), m), first = m + '-01', last = L.addDays(L.addMonths(m, 1) + '-01', -1), td = L.todayISO(), next = L.addMonths(m, 1);
    // La prime reste sur son mois, sauf si on l'a décalée au dernier arrêt
    const cl = cfg().clotures || {}, dern = Object.keys(cl).sort().pop(), primeSuit = !!((c || cl[dern] || {}).prime);
    const f = openSheet('Arrêter les comptes', '<p class="small muted">' + esc('Tout ce qui est daté jusqu\'à ce jour reste sur ' + L.monthLabel(m) + '. Tout ce qui vient après passe sur ' + L.monthLabel(next) + ', dans l\'appli comme dans le mail.') + '</p>' +
      fld('Dernier jour compté (inclus)', '<input type="date" name="date" required min="' + first + '" max="' + last + '" value="' + esc(c ? c.date : td >= first && td <= last ? td : last) + '">') +
      '<label class="tgl"><input type="checkbox" name="prime"' + (primeSuit ? ' checked' : '') + '><span><b>Décaler aussi la prime d\'astreinte</b><small>Laisse décoché si elle est payée d\'avance, sur le mois entier.</small></span></label>' +
      '<p style="margin:16px 0 4px"><b>' + esc('Passera sur ' + L.monthLabel(next)) + '</b></p><div id="cloPv"></div>', async form => {
        const date = fv(form, 'date'); if (!date || L.monthOf(date) !== m) { toast('Choisis un jour de ce mois', true); return false; }
        const nc = Object.assign({}, cfg(), { clotures: Object.assign({}, cfg().clotures || {}, { [m]: { date, prime: form.elements.prime.checked } }) });
        if (await write('config', 'main', nc) === false) return false;
        S.cfg = nc; render(); if (fraisApres(m, date).length) await cloFrais(m);
        toast('Comptes arrêtés : la suite passe sur le mois suivant'); return true;
      });
    const pv = () => { const d = fv(f, 'date'); f.querySelector('#cloPv').innerHTML = d && L.monthOf(d) === m ? impactHTML(cloImpact(m, d, f.elements.prime.checked)) : ''; };
    f.addEventListener('input', pv); f.addEventListener('change', pv); pv();
  }
  async function cloFrais(m) {
    const c = L.cloture(cfg(), m), next = L.addMonths(m, 1), mv = c ? fraisApres(m, c.date) : []; if (!mv.length) return;
    if (!await ask('Déplacer ' + mv.length + ' dépense' + (mv.length > 1 ? 's' : '') + ' vers la note de frais de ' + L.monthLabel(next) + ' ?', 'Déplacer')) return;
    const nid = noteForMonth(next), dest = Object.assign({}, S.ndf[nid]); dest.lignes = (dest.lignes || []).concat(mv.map(x => x.l));
    if (await write('ndf', nid, dest) === false) return; // copie d'abord, retrait ensuite : aucune dépense perdue en cas d'échec
    for (const id of new Set(mv.map(x => x.note))) { const n = Object.assign({}, S.ndf[id]); n.lignes = (n.lignes || []).filter(l => !(l.date > c.date)); await write('ndf', id, n); }
    for (const x of mv) if (x.l.facture && S.docs[x.l.facture]) await write('docs', x.l.facture, Object.assign({}, S.docs[x.l.facture], { ndf: nid }));
    render();
  }
  async function cloDel(m) {
    if (!await ask('Rouvrir les comptes de ' + L.monthLabel(m) + ' ? Les heures et la prime reviennent sur ce mois. Les dépenses déjà déplacées restent où elles sont.', 'Rouvrir')) return;
    const cl = Object.assign({}, cfg().clotures || {}); delete cl[m]; saveCfg({ clotures: cl });
  }

  const POINT_ACTS = new Set(['pt', 'ptEdit', 'ptHist', 'ptHS', 'ptHSno', 'ptChoice', 'ptDay', 'rtabGo', 'rmdX', 'ics', 'newForm', 'paste', 'clo', 'cloDel', 'cloFrais', 'cloVoir', 'reste']);
  async function pointAction(a, k) {
    const day = L.todayISO();
    if (a === 'pt') return ptPush(k);
    if (a === 'ptEdit') return ptEdit(k || day);
    if (a === 'ptHist') return ptHist();
    if (a === 'clo') return cloForm(k);
    if (a === 'reste') { const i = k.indexOf(':'); return poseReste(k.slice(0, i), k.slice(i + 1).split(',')); }
    if (a === 'cloDel') return cloDel(k);
    if (a === 'cloFrais') return cloFrais(k);
    if (a === 'cloVoir') { ui.month = k; saveUI(); render(); $('#view').scrollTop = 0; return; }
    if (a === 'ptChoice') { const [ch, d] = k.split(':'); return setChoice(ch, d); }
    if (a === 'ptDay') return openDay(k);
    if (a === 'rtabGo') { ui.view = 'recap'; ui.recapTab = k; ui.month = L.monthOf(L.todayISO()); saveUI(); render(); $('#view').scrollTop = 0; return; }
    if (a === 'ptHS' || a === 'ptHSno') {
      const p = Object.assign({}, (S.pointage || {})[day] || {}); delete p.id; p.hs = a === 'ptHS' ? 'cree' : 'ignore';
      await write('pointage', day, p);
      if (a === 'ptHS') { const c = ptCalc(p), over = c.work - jourMin(); const from = L.toMin(c.last) - over; formHS(null, { date: day, plages: [[L.pad(Math.floor(from / 60)) + ':' + L.pad(from % 60), c.last]], duree: over, desc: t('Dépassement de la journée (pointage)') }); }
      return;
    }
    if (a === 'rmdX') { try { localStorage.setItem('ocx-' + k, L.todayISO()); } catch (e) { } return render(); }
    if (a === 'ics') return downloadICS();
    if (a === 'paste') return openPaste();
    if (a === 'newForm') { if (k === 'hs') return formHS(null, null); if (k === 'astreinte') return formAst(null, null); if (k === 'conge') return formConge(null, null); }
  }
  function notifChange(t) {
    if (t.dataset.notif) { saveCfg({ notif: Object.assign({}, NOTIF_DEF, cfg().notif || {}, { [t.dataset.notif]: t.checked }) }); return true; }
    if (t.dataset.wcded) { saveCfg({ wcDeduit: t.checked }); return true; }
    if (t.dataset.hor) { if (t.value) saveCfg({ horaires: Object.assign({}, hor(), { [t.dataset.hor]: t.value }) }); return true; }
    return false;
  }
  setInterval(() => { if (ui.view === 'home' && !$('#sheet').open && !$('#ask').open && document.visibilityState === 'visible') render(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ui.view === 'home' && !$('#sheet').open) render(); });

  // ===================== Temps de travail et solde d'heures =====================
  // Chaque jour pointé et terminé compte : travaillé − attendu (journée normale, 0 le week-end et les jours fériés, ½ journée si demi-congé).
  // Un dépassement se traite au choix : heure sup (sort du solde), temps de travail (reste dans le solde) ou ignoré (bénévole, hors solde).
  const CHOIX = { cree: 'Heure sup', compte: 'Temps de travail', ignore: 'Ignoré' };
  const sgn = m => (m > 0 ? '+' : m < 0 ? '−' : '') + L.fmtMin(Math.abs(m));
  function dayExpected(iso) {
    const w = L.dow(iso); if (w === 0 || w === 6 || L.ferie(iso)) return 0;
    const cg = arr(S.conges).find(c => iso >= c.from && iso <= (c.to || c.from));
    if (cg) return cg.demi ? Math.round(jourMin() / 2) : 0;
    return jourMin();
  }
  // Le solde démarre au premier jour pointé : les heures sup plus anciennes n'y touchent pas
  const debutPointage = () => Object.keys(S.pointage || {}).filter(k => ((S.pointage[k] || {}).ev || []).length).sort()[0] || '9999';
  // Vrai si les plages sont en dehors de la journée pointée (soir, week-end, jour sans pointage)
  function horsPointage(iso, plages, c) {
    const pl = (plages || []).filter(p => p && p[0] && p[1]); if (!pl.length) return false;
    if (!c.ev.length) return true;
    const a = L.toMin(c.ev[0].t), z = c.st === 'out' ? L.toMin(c.ev[c.ev.length - 1].t) : 1440;
    return !pl.some(p => { const s = L.toMin(p[0]); let e = L.toMin(p[1]); if (e <= s) e += 1440; return s < z && e > a; });
  }
  // Minutes qui iront dans le temps de travail si on enregistre cette heure sup
  function resteHS(id, iso, plages, dur) {
    if (!iso || !dur) return 0; const c = ptCalc((S.pointage || {})[iso], iso === L.todayISO());
    if (horsPointage(iso, plages, c)) return iso >= debutPointage() ? Math.max(0, L.plagesMin(plages) - dur) : 0;
    const b = dayBal(iso), old = id && S.entries[id], own = old && old.date === iso && !horsPointage(iso, old.plages, c) ? +old.duree || 0 : 0;
    return b.done && b.ch === 'cree' ? Math.max(0, b.over - (b.hsMin - own) - dur) : 0;
  }
  function dayBal(iso) {
    const p = (S.pointage || {})[iso], c = ptCalc(p, iso === L.todayISO()), exp = dayExpected(iso);
    const done = c.st === 'out', delta = c.work - exp, over = Math.max(0, delta), ch = p && p.hs;
    const hs = arr(S.entries).filter(e => e.type === 'hs' && e.date === iso), sum = l => l.reduce((s, e) => s + (+e.duree || 0), 0);
    const hsI = hs.filter(e => !horsPointage(iso, e.plages, c)), hsAll = sum(hs), hsMin = sum(hsI);
    // Restes : minutes au-delà de la durée retenue. Choix gardé sur la saisie : « garde », « oubli », ou rien (à choisir, compté en attendant)
    const restes = iso >= debutPointage() ? hs.filter(e => !hsI.includes(e)).map(e => ({ iso, hors: true, ids: [e.id], min: L.plagesMin(e.plages) - (+e.duree || 0), choix: e.reste || '' })).filter(r => r.min > 0) : [];
    const rest = restes.reduce((s, r) => s + (r.choix === 'oubli' ? 0 : r.min), 0);
    if (done && ch === 'cree' && hsI.length && over > hsMin) restes.push({ iso, hors: false, ids: hsI.map(e => e.id), min: over - hsMin, choix: (hsI.find(e => e.reste === 'oubli') || hsI.find(e => e.reste) || {}).reste || '' });
    let eff = delta;
    if (over > 0) { if (ch === 'ignore') eff = 0; else if (ch === 'cree') eff = restes.some(r => !r.hors && r.choix === 'oubli') ? 0 : over - hsMin; }
    if (done) eff += rest;
    return { iso, c, exp, done, delta, over, ch, hsMin, hsAll, rest, restes, eff, pending: done && over > 0 && !ch };
  }
  function balances() {
    const days = Object.keys(S.pointage || {}).sort().map(dayBal).filter(b => b.done && b.c.ev.length);
    const hsd = [...new Set(arr(S.entries).filter(e => e.type === 'hs' && e.date >= debutPointage()).map(e => e.date))].sort().reverse().map(dayBal);
    const restes = hsd.flatMap(b => b.restes), aChoisir = restes.filter(r => r.choix !== 'garde' && r.choix !== 'oubli');
    const rests = hsd.filter(b => b.rest && !(b.done && b.c.ev.length)), rmin = rests.reduce((s, b) => s + b.rest, 0);
    const tot = days.reduce((s, b) => s + b.eff, 0) + rmin;
    const plus = days.reduce((s, b) => s + Math.max(0, b.eff), 0) + rmin, minus = days.reduce((s, b) => s + Math.max(0, -b.eff), 0);
    const pending = days.filter(b => b.pending);
    return { days, rests, restes, aChoisir, tot, plus, minus, pending, pendMin: pending.reduce((s, b) => s + b.over, 0) + aChoisir.reduce((s, r) => s + r.min, 0) };
  }
  const resteEtat = r => r.choix === 'garde' ? 'Dans ton temps de travail' : r.choix === 'oubli' ? 'Oublié, pas compté' : 'À choisir, compté en attendant';
  const resteBtns = r => '<div class="btns" style="margin:6px 0 2px">' + [['garde', 'Temps de travail'], ['oubli', 'Oublier']].map(([k, lab]) => '<button type="button" class="btn sm' + (r.choix === k ? ' pri' : '') + '" aria-pressed="' + (r.choix === k) + '" data-act="reste" data-k="' + k + ':' + esc(r.ids.join(',')) + '">' + esc(lab) + '</button>').join('') + '</div>';
  const resteHTML = r => '<div style="padding:10px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:12px"><span><b>' + esc(L.JOURS[L.dow(r.iso)] + ' ' + L.dayMonth(r.iso)) + '</b><br><small class="muted">' + esc(resteEtat(r)) + '</small></span><b' + (r.choix === 'oubli' ? ' class="muted"' : ' class="pos"') + '>' + esc(r.choix === 'oubli' ? L.fmtMin(r.min) : sgn(r.min)) + '</b></div>' + resteBtns(r) + '</div>';
  // Enregistre le choix sur la saisie : rien n'est effacé, on peut revenir dessus. « frais » = saisie tout juste envoyée, pas encore relue
  async function poseReste(choix, ids, frais) {
    if (choix !== 'garde' && choix !== 'oubli') return;
    for (const id of ids) {
      const e = (frais && frais[id]) || S.entries[id]; if (!e) continue;
      const o = Object.assign({}, e, { reste: choix }); delete o.id; if (await write('entries', id, o) === false) return;
    }
    toast(choix === 'garde' ? 'Ajouté à ton temps de travail' : 'Oublié. Tu peux changer d\'avis dans Mois → Heures'); render();
  }
  async function demandeReste(eid, obj, min) {
    const ch = await askMulti('Il reste ' + L.fmtMin(min) + ' sur ton heure sup du ' + L.dayMonth(obj.date) + '. Tu en fais quoi ?', [{ label: 'Ajouter à mon temps de travail', v: 'garde', pri: true }, { label: 'Oublier', v: 'oubli' }, { label: 'Décider plus tard', v: null }]);
    if (!ch) return;
    const c = ptCalc((S.pointage || {})[obj.date], obj.date === L.todayISO()), ids = [eid];
    if (!horsPointage(obj.date, obj.plages, c)) arr(S.entries).forEach(e => { if (e.type === 'hs' && e.date === obj.date && e.id !== eid && !horsPointage(e.date, e.plages, c)) ids.push(e.id); });
    await poseReste(ch, ids, { [eid]: obj });
  }
  function overChoiceHTML(b) {
    if (!(b.done && b.over > 0)) return '';
    const cur = b.ch ? '<div class="small muted">Choix : <b>' + esc(CHOIX[b.ch]) + '</b>' + (b.ch === 'cree' ? ' (' + esc(L.fmtMin(b.hsMin)) + ' d\'heure sup saisie)' : '') + '</div>' + (b.ch === 'cree' && b.over > b.hsMin ? '<div class="small">' + (r => '<b' + (r && r.choix === 'oubli' ? '' : ' class="pos"') + '>' + esc(r && r.choix === 'oubli' ? L.fmtMin(r.min) : sgn(b.over - b.hsMin)) + '</b> <span>' + esc(r && r.choix === 'oubli' ? 'de reste : oublié, pas compté' : 'dans ton temps de travail (le reste du dépassement)') + '</span>')(b.restes.find(r => !r.hors)) + '</div>' : b.ch === 'cree' && b.hsMin > b.over ? '<div class="small neg">' + esc('Heures sup saisies : plus que le dépassement du jour. La différence est retirée de ton solde ; vérifie qu\'il n\'y a pas de doublon.') + '</div>' : '') : '';
    const btn = (k, lab, pri) => '<button class="btn sm' + (pri ? ' pri' : '') + (b.ch === k ? ' on' : '') + '" data-act="ptChoice" data-k="' + esc(k + ':' + b.iso) + '">' + esc(lab) + '</button>';
    return '<div class="ptsug"><b>' + esc(L.fmtMin(b.c.work)) + ' travaillées</b>, soit ' + esc(L.fmtMin(b.over)) + ' de plus que ta journée de ' + esc(L.fmtMin(b.exp || jourMin())) + '. Que faire de ce temps ?' +
      '<div class="btns">' + btn('cree', 'Heure sup', !b.ch) + btn('compte', 'Temps de travail') + btn('ignore', 'Ignorer') + '</div>' +
      '<div class="small muted">Heure sup : payée, elle ne rattrape pas un retard. Temps de travail : compte dans ton solde et rattrape les jours plus courts. Ignorer : pas compté.</div>' + cur + '</div>';
  }
  async function setChoice(choice, iso) {
    let auth = null;
    if (choice === 'cree') { auth = await hsAuthCheck(true); if (!auth) return; if (auth === 'compte') return setChoice('compte', iso); }
    const p = Object.assign({ ev: [] }, (S.pointage || {})[iso] || {}); delete p.id; p.hs = choice;
    await write('pointage', iso, p);
    if (choice === 'cree') {
      const b = dayBal(iso), over = b.over - b.hsMin;
      if (over > 0) { const from = L.toMin(b.c.last) - over; formHS(null, { date: iso, plages: [[L.pad(Math.floor(from / 60)) + ':' + L.pad(from % 60), b.c.last]], duree: over, desc: t('Dépassement de la journée (pointage)'), autorise: auth }); }
    } else toast(choice === 'compte' ? 'Ajouté à ton temps de travail' : 'Dépassement ignoré');
  }
  function soldeLine() {
    const B = balances(), ws = L.weekStart(L.todayISO());
    let wk = 0, wexp = 0; for (let i = 0; i < 7; i++) { const d = L.addDays(ws, i); const b = dayBal(d); if (b.c.ev.length) { wk += b.c.work; } wexp += dayExpected(d); }
    return '<div class="ptsolde"><span>Solde <b class="' + (B.tot < 0 ? 'neg' : 'pos') + '">' + esc(sgn(B.tot)) + '</b></span><span>Semaine ' + esc(L.fmtMin(wk)) + ' / ' + esc(L.fmtMin(wexp)) + '</span><button class="lnk" data-act="rtabGo" data-k="temps">Détail</button></div>';
  }

  // Onglet Récap → Temps de travail
  function vTemps() {
    const m = ui.month, B = balances();
    const inM = B.days.filter(b => L.monthOf(b.iso) === m);
    const mWork = inM.reduce((s, b) => s + b.c.work, 0), mExp = inM.reduce((s, b) => s + b.exp, 0), mEff = inM.reduce((s, b) => s + b.eff, 0) + B.rests.filter(b => L.monthOf(b.iso) === m).reduce((s, b) => s + b.rest, 0);
    const mHS = inM.filter(b => b.ch === 'cree').reduce((s, b) => s + Math.min(b.hsMin, b.over), 0);
    let html = monthNav('month', m) +
      '<section class="card hero"><div class="hl">Solde d\'heures global</div><div class="sv big ' + (B.tot < 0 ? 'neg' : 'pos') + '">' + esc(sgn(B.tot)) + '</div>' +
      '<div class="hrow">' + esc(B.tot < 0 ? 'Il te reste ' + L.fmtMin(-B.tot) + ' à rattraper.' : B.tot > 0 ? 'Tu as ' + L.fmtMin(B.tot) + ' d\'avance.' : 'Tu es à l\'équilibre.') + '</div>' +
      '<div class="bal3"><span><small>Jours en plus</small><b class="pos">' + esc(sgn(B.plus)) + '</b></span><span><small>Jours en moins</small><b class="neg">' + esc(sgn(-B.minus)) + '</b></span><span><small>Dont à traiter</small><b>' + esc(sgn(B.pendMin)) + '</b></span></div>' +
      '<div class="small muted">' + esc('Solde = jours en plus − jours en moins. Dès 1 min de dépassement, l\'appli te demande quoi en faire ; tant que tu n\'as pas choisi, il est compté dans le solde. Les retards comptent directement.') + '</div></section>' +
      '<div class="grid3">' + stat('Travaillé', L.fmtMin(mWork), L.monthLabel(m)) + stat('Attendu', L.fmtMin(mExp), inM.length + ' j pointés') + stat('Solde du mois', sgn(mEff), mHS ? 'HS ' + L.fmtMin(mHS) : '') + '</div>';
    if (B.pending.length) html += '<section class="card rmd"><div><b>' + B.pending.length + ' dépassement' + (B.pending.length > 1 ? 's' : '') + ' à traiter</b> : choisis heure sup, temps de travail ou ignorer.</div><div class="btns">' + B.pending.slice(0, 4).map(b => '<button class="btn sm" data-act="ptDay" data-k="' + esc(b.iso) + '">' + esc(L.dayMonth(b.iso) + ' · +' + L.fmtMin(b.over)) + '</button>').join('') + '</div></section>';
    // semaines du mois
    const first = m + '-01', last = L.addDays(L.addMonths(m, 1) + '-01', -1);
    for (let ws = L.weekStart(first); ws <= last; ws = L.addDays(ws, 7)) {
      let w = 0, e = 0, ef = 0, rows = '', any = false;
      for (let i = 0; i < 7; i++) {
        const d = L.addDays(ws, i); const b = dayBal(d); const has = b.c.ev.length > 0;
        if (has && b.done) { w += b.c.work; e += b.exp; ef += b.eff; }
        if (has) any = true;
        if (b.rest && !(has && b.done)) { any = true; ef += b.rest; }
        if (!has && b.rest) { rows += '<button class="row" data-act="ptDay" data-k="' + d + '"><span class="rm"><b>' + esc(L.JOURS[L.dow(d)] + ' ' + L.dayMonth(d)) + '</b><small>Reste d\'heure sup</small></span><span class="rv"><b class="pos">' + esc(sgn(b.rest)) + '</b></span></button>'; continue; }
        if (!has && !b.exp) continue;
        const tag = !has ? '<small class="muted">non pointé</small>' : !b.done ? '<small class="muted">en cours</small>' : b.pending ? '<span class="tag t-astreinte">à choisir</span>' : b.ch && b.over > 0 ? '<small class="muted">' + esc(CHOIX[b.ch] + (b.ch === 'cree' && b.hsMin ? ' ' + L.fmtMin(b.hsMin) : '')) + '</small>' : '';
        rows += '<button class="row" data-act="ptDay" data-k="' + esc(d) + '"><span class="rm"><b>' + esc(L.JOURS[L.dow(d)] + ' ' + L.dayMonth(d)) + '</b><small>' + (has ? esc((b.c.first || '–').replace(':', 'h') + ' → ' + (b.c.last || '…').replace(':', 'h') + ' · pauses ' + L.fmtMin(b.c.pause) + (b.c.wc ? ' · WC ' + L.fmtMin(b.c.wc) : '')) : '') + '</small></span><span class="rv"><b>' + (has ? esc(L.fmtMin(b.c.work)) : '–') + '</b>' + (has && b.done ? '<small class="' + (b.eff < 0 ? 'neg' : b.eff > 0 ? 'pos' : '') + '">' + esc(sgn(b.eff)) + '</small>' : '') + tag + '</span></button>';
      }
      if (!rows || !any) continue;
      html += '<section class="card"><div class="ct">Semaine du ' + esc(L.dayMonth(ws)) + '<span class="ctr"><span>' + esc(L.fmtMin(w) + ' / ' + L.fmtMin(e)) + '</span><b class="' + (ef < 0 ? 'neg' : ef > 0 ? 'pos' : '') + '">' + esc(sgn(ef)) + '</b></span></div>' + rows + '</section>';
    }
    const rm = B.restes.filter(r => L.monthOf(r.iso) === m);
    if (rm.length) html += '<section class="card"><div class="ct">Restes d\'heures sup<span class="ctr"><b>' + esc(sgn(rm.reduce((s, r) => s + (r.choix === 'oubli' ? 0 : r.min), 0)) || '0 h') + '</b></span></div><p class="small muted">Les minutes au-delà de la durée retenue. Change d\'avis quand tu veux.</p>' + rm.map(resteHTML).join('') + '</section>';
    html += '<p class="muted small">Seuls les jours pointés et terminés comptent. Attendu : ' + esc(L.fmtMin(jourMin())) + ' par jour ouvré, la moitié pour une demi-journée de congé, rien le week-end, les jours fériés et les jours de congé. Une heure sup créée sort du solde ; si tu l\'arrondis à l\'heure inférieure, tu choisis de garder ou d\'oublier le reste.</p>';
    return html;
  }
  function openDay(iso) {
    const b = dayBal(iso);
    const tl = b.c.ev.length ? '<div class="ptl">' + b.c.ev.map(e => '<span class="pte pt-' + esc(e.k) + '">' + esc(e.t.replace(':', 'h')) + ' ' + esc(PT_LBL[e.k] || e.k) + '</span>').join('') + '</div>' : '<p class="muted">Aucun pointage ce jour-là.</p>';
    const f = openSheet(L.JOURS[L.dow(iso)] + ' ' + L.dayMonth(iso),
      tl + '<div class="grid3 ptt">' + stat('Travaillé', L.fmtMin(b.c.work)) + stat('Attendu', L.fmtMin(b.exp)) + stat('Solde', b.done ? sgn(b.eff) : b.rest ? sgn(b.rest) : '–') + '</div>' +
      '<div class="grid3 ptt">' + stat('Pauses', L.fmtMin(b.c.pause)) + stat('WC', L.fmtMin(b.c.wc), b.c.nwc ? b.c.nwc + ' fois' : '') + stat('Heures sup', L.fmtMin(b.hsAll)) + '</div>' + b.restes.filter(r => r.hors).map(r => '<div class="small"><b' + (r.choix === 'oubli' ? '' : ' class="pos"') + '>' + esc(r.choix === 'oubli' ? L.fmtMin(r.min) : sgn(r.min)) + '</b> <span>' + esc(r.choix === 'oubli' ? 'de reste : oublié, pas compté' : 'dans ton temps de travail (reste d\'heure sup)') + '</span></div>').join('') +
      overChoiceHTML(b) + '<div class="btns" style="margin-top:12px"><button type="button" class="btn" id="dEdit">Modifier le pointage</button></div>', async () => true);
    f.querySelector('button[value=save]').hidden = true;
    f.querySelector('#dEdit').onclick = () => { closeSheet(); ptEdit(iso); };
    f.onclick = ev => { const x = ev.target.closest('[data-act=ptChoice]'); if (!x) return; const [ch, d] = x.dataset.k.split(':'); closeSheet(); setChoice(ch, d); };
  }

  // ===================== Convention collective =====================
  function convCard() {
    const c = cfg(), R = L.rules(c), C = L.CONVENTIONS, y = L.todayISO().slice(0, 4), used = L.hsYear(arr(S.entries), y);
    const def = L.rules(Object.assign({}, c, { tauxHS1: '', tauxHS2: '', seuil25: '', contingent: '', dimTaux: '' }));
    const num = (k, lab, d, step, help) => '<label class="fld"><span>' + esc(lab) + '</span><input type="number" min="0" step="' + (step || '1') + '" data-cfgopt="' + esc(k) + '" placeholder="' + esc(d) + '" value="' + esc(c[k] === '' || c[k] == null || +c[k] === +d ? '' : c[k]) + '">' + (help ? '<small>' + esc(help) + '</small>' : '') + '</label>';
    const anc = R.anciennete.length ? R.anciennete.map(([a, j, ag]) => j + ' j après ' + a + ' ans' + (ag ? ' (si ' + ag + ' ans ou plus)' : '')).join(' · ') : 'aucun';
    const nowAnc = L.ancienneteDays(c, L.todayISO());
    return '<section class="card"><div class="ct">Convention collective</div>' +
      '<label class="fld"><span>Convention</span><select data-conv="1">' + Object.keys(C).map(k => '<option value="' + esc(k) + '"' + (k === R.key ? ' selected' : '') + '>' + esc(C[k].nom) + '</option>').join('') + '</select></label>' +
      (R.key === 'syntec' ? '<label class="fld"><span>Statut</span><select data-cfg="statut"><option value="etam"' + (c.statut === 'etam' ? ' selected' : '') + '>ETAM (contingent 130 h)</option><option value="cadre"' + (c.statut !== 'etam' ? ' selected' : '') + '>Ingénieur ou cadre (contingent 220 h)</option></select></label>' : '') +
      (R.anciennete.some(r => r[2]) ? '<label class="fld"><span>Date de naissance</span><input type="date" data-cfg="naissance" value="' + esc(c.naissance || '') + '"><small>Facultatif : certains congés d\'ancienneté dépendent de l\'âge.</small></label>' : '') +
      '<div class="rules"><div><b>Heures sup</b> <span>' + esc(R.taux1 + ' % pour les ' + R.seuil + ' premières heures au-delà de 35 h par semaine, ' + R.taux2 + ' % ensuite') + '</span></div>' +
      (R.dim ? '<div><b>Dimanche et jour férié</b> <span>' + esc('+ ' + R.dim + ' % en plus' + (R.key === 'syntec' ? ', puis + ' + Math.min(R.dim, R.dimHab) + ' % à partir du ' + (R.dimSeuil + 1) + 'e jour dans l\'année (article 6.3)' : '')) + '</span></div>' : '') +
      '<div><b>Contingent annuel</b> <span>' + esc(R.contingent + ' h') + '</span> · <span class="' + (used > R.contingent ? 'neg' : '') + '">' + esc(L.fmtH(used) + ' utilisées en ' + y) + '</span></div>' +
      '<div><b>Congés d\'ancienneté</b> <span>' + esc(anc) + '</span>' + (nowAnc ? ' · <b>' + esc(nowAnc + ' j pour toi') + '</b>' : '') + '</div>' +
      (R.primeVacances ? '<div><b>Prime de vacances</b> <span>obligatoire, au moins 10 % de la masse des indemnités de congés payés</span></div>' : '') + '</div>' +
      '<details class="adv"><summary>Accord d\'entreprise : modifier les règles</summary><p class="small muted">Un accord d\'entreprise peut fixer d\'autres taux (jamais moins de 10 %) ou un autre contingent. Laisse vide pour garder la règle de la convention.</p>' +
      '<div class="g2">' + num('tauxHS1', 'Majoration 1 (%)', def.taux1) + num('seuil25', 'Heures au 1er taux / semaine', def.seuil, '0.5') + '</div><div class="g2">' + num('tauxHS2', 'Majoration 2 (%)', def.taux2) + num('contingent', 'Contingent annuel (h)', def.contingent) + '</div>' + num('dimTaux', 'Dimanche et férié : majoration en plus (%)', def.dim, '1', 'Ajoutée à celle des heures sup. 0 pour ne pas la compter.') + '</details>' +
      '<p class="small muted">Règles simplifiées, à vérifier avec ta convention, ton accord d\'entreprise et ton bulletin. Sources : Code du travail, Légifrance, code.travail.gouv.fr.</p></section>';
  }
  function convChange(t) {
    if (t.dataset.conv) { saveCfg({ convention: t.value, tauxHS1: '', tauxHS2: '', seuil25: '', contingent: '', dimTaux: '' }); return true; }
    if (t.dataset.cfgopt) {
      const k = t.dataset.cfgopt, v = t.value.trim();
      if (v === '') { saveCfg({ [k]: '' }); return true; }
      const n = +v; if (!isFinite(n) || n < 0 || n > 10000) { toast('Valeur invalide', true); t.value = ''; return true; }
      if ((k === 'tauxHS1' || k === 'tauxHS2') && n < 10) toast('Le taux ne peut pas être inférieur à 10 % : 10 % sera appliqué', true);
      saveCfg({ [k]: n }); return true;
    }
    return false;
  }

  // ===================== Synchronisation (optionnelle) =====================
  // Les données peuvent rester sur l'appareil (par défaut) ou être copiées sur un serveur pour être retrouvées
  // sur tous tes appareils. Elles sont chiffrées dans le navigateur (AES-GCM, clé dérivée de ta clé de synchro) :
  // le serveur ne stocke qu'un bloc illisible. Les fichiers joints (PDF, photos) restent sur l'appareil.
  const SYNC_KEY = 'overclock-sync';
  let SYNC = { url: '', token: '', rev: 0, dirty: false, at: 0, err: '' }, syncApplying = false, syncT = 0, syncBusy = false, cryptoKey = null;
  try { Object.assign(SYNC, JSON.parse(localStorage.getItem(SYNC_KEY) || '{}')); } catch (e) { }
  const syncOn = () => !!(SYNC.url && SYNC.token);
  const syncSave = () => { try { localStorage.setItem(SYNC_KEY, JSON.stringify(SYNC)); } catch (e) { } };
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function syncKey() {
    if (cryptoKey) return cryptoKey;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(SYNC.token), 'PBKDF2', false, ['deriveKey']);
    cryptoKey = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('overclock-sync-v2'), iterations: 600000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return cryptoKey;
  }
  // Identifiant envoyé au serveur : empreinte de la clé, jamais la clé elle-même.
  // Le serveur (et son administrateur) ne connaît donc pas la clé qui sert à chiffrer.
  async function authId(secret) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('overclock-auth-v2:' + secret)));
    return [...h].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const genSecret = () => b64(crypto.getRandomValues(new Uint8Array(24))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function seal(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await syncKey(), new TextEncoder().encode(JSON.stringify(obj))); return { v: 2, iv: b64(iv), ct: b64(new Uint8Array(ct)) }; }
  async function unseal(box) { if (!box || box.v !== 2 || typeof box.iv !== 'string' || typeof box.ct !== 'string') throw new Error('Format de données inconnu'); const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await syncKey(), unb64(box.ct)); return JSON.parse(new TextDecoder().decode(pt)); }
  const snapshot = () => ({ entries: S.entries, conges: S.conges, planning: S.planning, bulletins: S.bulletins, primes: S.primes, ndf: S.ndf, docs: S.docs, pointage: S.pointage, cfg: S.cfg });
  async function api(method, body) {
    const r = await fetch(SYNC.url, { method, credentials: 'omit', referrerPolicy: 'no-referrer', headers: Object.assign({ 'X-Overclock-Token': await authId(SYNC.token) }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    let j = null; try { j = await r.json(); } catch (e) { }
    if (r.status === 401) throw new Error('Clé refusée : l\'identifiant serveur n\'est pas enregistré sur le serveur');
    if (r.status === 429) throw new Error('Trop de tentatives : réessaie dans 15 minutes');
    if (!r.ok && r.status !== 409) throw new Error('Serveur injoignable (' + r.status + ')');
    return { status: r.status, j: j || {} };
  }
  function syncStatus(txt, bad) { SYNC.err = bad ? txt : ''; syncSave(); if (syncOn()) setStatus(txt, bad ? 'warn' : 'ok'); }
  function applyRemote(data) { syncApplying = true; Object.assign(S, { entries: {}, conges: {}, planning: {}, bulletins: {}, primes: {}, ndf: {}, docs: {}, pointage: {} }, cleanData(data)); persist(); syncApplying = false; render(); }
  // Récupère la version du serveur ; en cas de modifications locales non envoyées, demande laquelle garder
  async function syncPull(manual) {
    if (!syncOn() || syncBusy) return; syncBusy = true; let next = null;
    try {
      const { j } = await api('GET');
      if (!j.rev || j.rev === SYNC.rev) { if (SYNC.dirty) next = 'push'; else { syncStatus('Synchronisé'); if (manual) toast('Déjà à jour'); } }
      else {
        const data = await unseal(j.data);
        let keep = 'srv';
        if (SYNC.dirty && SYNC.rev) keep = await askMulti('Tes données ont changé sur cet appareil et sur un autre. Quelle version garder ?', [{ v: 'srv', label: 'Celle du serveur (autre appareil)' }, { v: 'loc', label: 'Celle de cet appareil', pri: true }, { v: null, label: 'Décider plus tard' }]);
        if (keep === 'loc') { SYNC.rev = j.rev; syncSave(); next = 'push'; }
        else if (keep === 'srv') { applyRemote(data); SYNC.rev = j.rev; SYNC.dirty = false; SYNC.at = Date.now(); syncStatus('Synchronisé'); if (manual) toast('Données récupérées du serveur'); }
        else syncStatus('Synchro en attente', true);
      }
    } catch (e) { syncStatus(e.name === 'OperationError' ? 'Clé de chiffrement différente de celle des données du serveur' : e.message, true); }
    finally { syncBusy = false; }
    if (next === 'push') return syncPush();
  }
  async function syncPush() {
    if (!syncOn() || syncBusy) return; syncBusy = true; let next = null;
    try {
      const { status, j } = await api('PUT', { base: SYNC.rev || 0, data: await seal(snapshot()) });
      if (status === 409) next = 'pull';
      else { SYNC.rev = j.rev; SYNC.dirty = false; SYNC.at = Date.now(); syncStatus('Synchronisé'); }
    } catch (e) { syncStatus(e.message, true); }
    finally { syncBusy = false; }
    if (next === 'pull') return syncPull();
  }
  function syncDirty() { if (syncApplying || !syncOn()) return; SYNC.dirty = true; syncSave(); clearTimeout(syncT); syncT = setTimeout(syncPush, 1500); }
  // Adresse de synchro : chemin relatif, https://, ou http:// uniquement en local (jamais de données en clair sur le réseau)
  function syncUrlOk(u) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith('//')) { try { const x = new URL(u); return x.protocol === 'https:' || (x.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(x.hostname)); } catch (e) { return false; } }
    return /^[\w./-]{1,200}$/.test(u);
  }
  async function syncEnable(url, token, firstPush) {
    SYNC = { url, token, rev: 0, dirty: false, at: 0, err: '' }; cryptoKey = null; syncSave();
    try {
      const { j } = await api('GET');
      if (j.rev) {
        const ch = await askMulti('Le serveur contient déjà des données. Que faire ?', [{ v: 'srv', label: 'Récupérer les données du serveur', pri: true }, { v: 'loc', label: 'Les remplacer par celles de cet appareil' }, { v: null, label: 'Annuler' }]);
        if (!ch) { SYNC = { url: '', token: '', rev: 0, dirty: false, at: 0, err: '' }; syncSave(); return false; }
        if (ch === 'srv') { const data = await unseal(j.data); applyRemote(data); SYNC.rev = j.rev; SYNC.at = Date.now(); syncStatus('Synchronisé'); toast('Données récupérées du serveur'); return true; }
        SYNC.rev = j.rev;
      }
      SYNC.dirty = true; syncSave(); await syncPush(); if (!SYNC.err) toast('Synchronisation activée'); return !SYNC.err;
    } catch (e) { syncStatus(e.name === 'OperationError' ? 'Clé de chiffrement différente de celle des données du serveur' : e.message, true); toast(SYNC.err, true); return false; }
  }
  function syncCard() {
    const on = syncOn(), when = SYNC.at ? new Date(SYNC.at).toLocaleString(L.LOC, { dateStyle: 'short', timeStyle: 'short' }) : '';
    return '<section class="card"><div class="ct">Synchronisation entre appareils</div>' +
      (on ? '<p class="small">' + (SYNC.err ? '<span class="neg">' + esc(SYNC.err) + '</span>' : 'Active · dernière synchro ' + esc(when || '–')) + '</p><p class="small muted">' + esc(SYNC.url) + '</p><div class="btns"><button class="btn" data-act="syncNow">Synchroniser maintenant</button><button class="btn" data-act="syncOff">Désactiver</button></div>'
        : '<p class="small">Par défaut, tes données restent sur cet appareil. Si tu héberges Overclock avec son module de synchro (Cloudflare Pages, hébergement PHP, VPS…), tu peux les retrouver sur tous tes appareils. Elles sont chiffrées avant l\'envoi : le serveur ne peut pas les lire.</p>' +
          '<label class="fld"><span>Adresse de synchro</span><input id="syUrl" placeholder="api/sync" value="' + esc(SYNC.url || (location.protocol.startsWith('http') && !window.OCNative ? 'api/sync' : '')) + '"><small>Cloudflare Pages : api/sync · hébergement PHP : api/sync.php</small></label>' +
          '<label class="fld"><span>Clé secrète</span><input id="syTok" type="password" autocomplete="off" minlength="16" maxlength="200"><small>Au moins 16 caractères. La même sur tous tes appareils. Elle chiffre tes données : ne la donne à personne, et garde-la (sans elle, les données du serveur sont illisibles).</small></label>' +
          '<div class="btns"><button class="btn" data-act="syncGen">Générer une clé</button><button class="btn" data-act="syncShow">Afficher</button></div>' +
          '<label class="fld"><span>Identifiant serveur</span><input id="syId" readonly placeholder="calculé à partir de la clé"><small>C\'est lui, et seulement lui, qu\'on ajoute dans la configuration du serveur (SYNC_TOKENS ou config.php). Il ne permet pas de déchiffrer tes données.</small></label>' +
          '<button class="btn pri" data-act="syncOn">Activer la synchronisation</button>') +
      '<p class="small muted">Les fichiers joints (bulletins PDF, factures, photos) restent sur l\'appareil où tu les as ajoutés.</p></section>';
  }
  async function syncAction(a) {
    if (a === 'syncGen') { const k = genSecret(); $('#syTok').value = k; $('#syTok').type = 'text'; $('#syId').value = await authId(k); return; }
    if (a === 'syncShow') { const i = $('#syTok'); i.type = i.type === 'password' ? 'text' : 'password'; return; }
    if (a === 'syncOn') { const url = ($('#syUrl').value || '').trim(), tok = ($('#syTok').value || '').trim(); if (!url || tok.length < 16 || tok.length > 200) return toast('Indique l\'adresse et une clé de 16 à 200 caractères', true); if (!syncUrlOk(url)) return toast('Adresse refusée : utilise https:// (ou un chemin comme api/sync)', true); await syncEnable(url, tok); render(); }
    if (a === 'syncNow') { await syncPull(true); render(); }
    if (a === 'syncOff') { if (!(await ask('Désactiver la synchronisation sur cet appareil ? Les données restent ici et sur le serveur.', 'Désactiver'))) return; await pushOff(true); SYNC = { url: '', token: '', rev: 0, dirty: false, at: 0, err: '' }; cryptoKey = null; syncSave(); setStatus('Enregistré sur cet appareil', 'ok'); render(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && syncOn()) syncPull(); });
  document.addEventListener('input', e => { if (e.target.id !== 'syTok') return; const v = e.target.value.trim(), o = $('#syId'); if (!o) return; if (v.length < 16) { o.value = ''; return; } authId(v).then(h => { if (e.target.value.trim() === v) o.value = h; }); });

  // ===================== Notifications (appli web hébergée sur Cloudflare) =====================
  // L'appli envoie au serveur les 3 prochaines semaines de rappels : une heure et un code par rappel, rien d'autre.
  // Un programme réveillé toutes les 5 minutes (server/rappels.js) envoie ceux qui sont échus. Pointer retire le rappel du jour.
  const PUSH_KEY = 'overclock-push';
  let PUSH = { on: false, endpoint: '', srv: false, sent: '', run: 0 }, pushT = 0, pushBusy = false;
  try { Object.assign(PUSH, JSON.parse(localStorage.getItem(PUSH_KEY) || '{}')); } catch (e) { }
  const pushSave = () => { try { localStorage.setItem(PUSH_KEY, JSON.stringify(PUSH)); } catch (e) { } };
  const pushCan = () => !NAT && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const swReady = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('L\'appli n\'est pas encore installée : recharge la page, puis réessaie')), 8000))]);
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Seulement le serveur qui héberge cette appli, en version Cloudflare (api/sync)
  function pushUrl() { if (!syncOn() || NAT) return ''; try { const u = new URL(SYNC.url, location.href); return u.origin === location.origin && /\/api\/sync$/.test(u.pathname) ? u.href.replace(/sync$/, 'push') : ''; } catch (e) { return ''; } }
  async function pushApi(method, body) {
    let r, j = null;
    try { r = await fetch(pushUrl(), { method, credentials: 'same-origin', cache: 'no-store', referrerPolicy: 'no-referrer', headers: Object.assign({ 'X-Overclock-Token': await authId(SYNC.token) }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }); j = await r.json(); } catch (e) { }
    if (r && r.status === 401) throw new Error('Clé refusée : l\'identifiant serveur n\'est pas enregistré sur le serveur');
    if (!r || !j) throw new Error('Ton hébergement ne propose pas encore les notifications : mets-le à jour, puis réessaie');
    return { status: r.status, j };
  }
  const pushItems = () => upcoming(21, 120).map(x => { const [y, m, d] = x.d.split('-').map(Number), [hh, mm] = x.hm.split(':').map(Number); return { t: new Date(y, m - 1, d, hh, mm).getTime(), k: x.k }; });
  function pushAfter() { if (!(PUSH.on || PUSH.srv) || !pushUrl()) return; clearTimeout(pushT); pushT = setTimeout(() => pushSend(), 2500); }
  async function pushSend(sub) {
    const items = pushItems(), sig = JSON.stringify(items); if (!sub && sig === PUSH.sent) return;
    try { const { status, j } = await pushApi('PUT', Object.assign({ items }, sub ? { sub } : {})); if (status !== 200) throw new Error('Serveur injoignable (' + status + ')'); PUSH.sent = sig; PUSH.srv = j.n > 0; pushSave(); }
    catch (e) { if (sub) throw e; } // sinon : nouvel essai au prochain changement ou à la prochaine ouverture
  }
  const subJSON = s => { const o = s.toJSON(); return { endpoint: o.endpoint, keys: { p256dh: o.keys.p256dh, auth: o.keys.auth }, l: L.LANG === 'en' ? 'en' : 'fr' }; };
  async function pushStart() {
    if (!pushUrl()) return;
    try {
      const { j } = await pushApi('GET'); PUSH.srv = j.n > 0; PUSH.run = j.run || 0; let sub = null;
      if (PUSH.on && pushCan()) { const s = await (await swReady()).pushManager.getSubscription(); if (!s || Notification.permission !== 'granted') PUSH.on = false; else if (s.endpoint !== PUSH.endpoint || !PUSH.srv) { sub = subJSON(s); PUSH.endpoint = s.endpoint; } }
      pushSave(); if (sub) await pushSend(sub); else pushAfter(); if (ui.view === 'settings') scheduleRender();
    } catch (e) { }
  }
  async function pushOn() {
    const perm = await Notification.requestPermission(); // d'abord : Safari exige que la demande suive directement le toucher
    if (perm !== 'granted') throw new Error('Notifications refusées : autorise-les dans les réglages du téléphone ou du navigateur');
    const { j } = await pushApi('GET'); if (!j.key) throw new Error('Il manque l\'espace KV sur ton Cloudflare (étape 10 du guide)');
    const pm = (await swReady()).pushManager, old = await pm.getSubscription(); if (old) await old.unsubscribe();
    const s = await pm.subscribe({ userVisibleOnly: true, applicationServerKey: unb64(j.key.replace(/-/g, '+').replace(/_/g, '/')) });
    await pushSend(subJSON(s)); PUSH.on = true; PUSH.endpoint = s.endpoint; PUSH.run = j.run || 0; pushSave();
    toast('Notifications activées');
  }
  async function pushOff(quiet) {
    if (!PUSH.on) return; const ep = PUSH.endpoint;
    try { const s = await (await swReady()).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) { }
    try { const { j } = await pushApi('DELETE', { endpoint: ep }); PUSH.srv = j.n > 0; } catch (e) { }
    PUSH.on = false; PUSH.endpoint = ''; PUSH.sent = ''; pushSave(); if (!quiet) toast('Notifications désactivées sur cet appareil');
  }
  async function pushAction(a) {
    if (pushBusy) return; pushBusy = true;
    try {
      if (a === 'pushOn') await pushOn(); else if (a === 'pushOff') await pushOff();
      else { const { status, j } = await pushApi('POST', { endpoint: PUSH.endpoint }); if (status === 200) toast('Notification de test envoyée'); else { if (j.error === 'not_subscribed' || j.status === 410 || j.status === 404) { PUSH.on = false; pushSave(); } throw new Error('La notification n\'est pas partie : désactive puis réactive'); } }
    } catch (e) { toast(e.message || String(e), true); } finally { pushBusy = false; render(); }
  }
  function pushHTML() {
    const p = x => '<p class="small muted">' + x + '</p>', h = '<h3 class="mh">Notifications</h3>', late = Date.now() - (PUSH.run || 0) > 30 * 60e3;
    if (!pushCan()) return h + p(isIOS() ? 'Sur iPhone, ajoute d\'abord l\'appli à l\'écran d\'accueil (Safari → Partager → Sur l\'écran d\'accueil), puis ouvre-la depuis son icône.' : 'Ce navigateur ne permet pas les notifications.');
    if (!pushUrl()) return h + p('Pour recevoir de vraies notifications, même appli fermée, héberge ta copie sur Cloudflare et active la synchronisation (étapes 10 et 11 du guide). Sinon, utilise le fichier agenda ci-dessous.');
    if (!PUSH.on) return h + '<button class="btn pri" data-act="pushOn">Activer les notifications</button>' + p('Même appli fermée, et pas de rappel si tu as déjà pointé. Le serveur ne reçoit que l\'heure et le type de chaque rappel, jamais tes heures ni ton salaire.');
    return h + '<p class="small"><span class="ok">✓ Actives sur cet appareil</span></p>' + (late ? '<p class="small neg">Le programme d\'envoi ne tourne pas encore sur ton Cloudflare : suis l\'étape 11 du guide. Le test ci-dessous marche quand même.</p>' : '') +
      '<div class="btns"><button class="btn" data-act="pushTest">Envoyer un test</button><button class="btn" data-act="pushOff">Désactiver</button></div>' + p('Ouvre l\'appli au moins une fois toutes les 3 semaines : les rappels sont préparés pour cette durée. Un rappel peut arriver jusqu\'à 5 minutes après l\'heure.');
  }

  // ===================== Tutoriel et assistant de démarrage =====================
  const TUTO_KEY = 'overclock-tuto', WIZ_KEY = 'overclock-wizard';
  const TUTO = [
    ['👋 Bienvenue dans Overclock', 'Overclock suit tes heures sup, tes astreintes, tes congés, ton pointage et tes notes de frais. Les données affichées sont fictives : explore librement. Tout reste dans ce navigateur, sur cet appareil.'],
    ['⏱ Pointage', 'Sur l\'accueil, pointe ton arrivée, tes pauses (WC compris), ta reprise et ton départ en un geste. Si ta journée dépasse sa durée normale, l\'appli te propose de créer l\'heure sup déjà remplie.'],
    ['➕ Heures sup et astreintes', 'Le bouton + ajoute une heure sup, une intervention d\'astreinte, un congé ou une prime. Les majorations sont calculées par semaine : 25 % pour les 8 premières heures au-delà de 35 h, 50 % ensuite. Tes anciennes interventions se collent depuis un tableur (Saisies → Astreintes).'],
    ['📄 Bulletins de paie', 'Importe tes bulletins en PDF : l\'appli essaie de lire le mois et les montants (brut, heures sup, primes, net, impôt…). Si ton bulletin n\'est pas reconnu, saisis les chiffres à la main. Le récap compare ensuite le calculé et le payé.'],
    ['🏖 Congés, frais et documents', 'Les congés sont décomptés en jours ouvrables (vendredi = 2 jours, réglable). Les notes de frais se préparent mois par mois avec leurs factures, puis s\'impriment en PDF. Tout est rangé dans Docs.'],
    ['🔔 Rappels', 'Les rappels (pointage, astreinte du jour, bulletin, fin de mois, heures sup du soir) s\'affichent en haut de l\'accueil. Pour les recevoir sur ton téléphone même appli fermée, télécharge le fichier agenda dans Réglages → Pointage et rappels. Chaque rappel se désactive séparément.'],
    ['🚀 À toi de jouer', 'Quand tu as fait le tour, efface la démo : importe ton dernier bulletin de salaire et l\'appli se configure presque toute seule (nom, entreprise, convention, salaire, mutuelle…). Un assistant t\'aide ensuite à vérifier et compléter. Tu peux revoir ce tutoriel dans Réglages → Aide.']
  ];
  function openTuto(i) {
    i = i || 0; const [title, txt] = TUTO[i], last = i === TUTO.length - 1;
    let off = false; try { off = localStorage.getItem(TUTO_KEY) === 'off'; } catch (e) { }
    const f = openSheet(title,
      '<p class="tuto">' + esc(txt) + '</p><div class="dots">' + TUTO.map((_, k) => '<span class="' + (k === i ? 'on' : '') + '"></span>').join('') + '</div>' +
      '<div class="btns">' + (i ? '<button type="button" class="btn" id="tPrev">‹ Précédent</button>' : '') + (last ? (cfg().demo ? '<button type="button" class="btn pri" id="tStart">Effacer la démo et commencer</button>' : '') + '<button type="button" class="btn" id="tEnd">Terminer</button>' : '<button type="button" class="btn pri" id="tNext">Suivant ›</button>') + '</div>' +
      '<label class="chk" style="margin-top:14px"><input type="checkbox" id="tOff"' + (off ? ' checked' : '') + '> Ne plus afficher au démarrage</label>',
      async () => true);
    f.querySelector('button[value=save]').hidden = true;
    const q = s => f.querySelector(s);
    q('#tOff').onchange = e => { try { localStorage.setItem(TUTO_KEY, e.target.checked ? 'off' : 'on'); } catch (x) { } };
    if (q('#tPrev')) q('#tPrev').onclick = () => { closeSheet(); openTuto(i - 1); };
    if (q('#tNext')) q('#tNext').onclick = () => { closeSheet(); openTuto(i + 1); };
    if (q('#tEnd')) q('#tEnd').onclick = () => closeSheet();
    if (q('#tStart')) q('#tStart').onclick = () => { closeSheet(); resetAll(); };
  }

  // Assistant de démarrage : une étape par écran, reprise possible depuis Réglages → Aide
  const WIZ_N = 6;
  function openWizard(step) {
    step = Math.max(0, Math.min(WIZ_N - 1, step || 0));
    try { localStorage.setItem(WIZ_KEY, String(step)); } catch (e) { }
    const c = Object.assign({ jourH: 7 }, cfg()), h = (k, lab, type, extra) => fld(lab, '<input name="' + esc(k) + '" type="' + (type || 'text') + '"' + (extra || '') + ' value="' + esc(c[k] ?? '') + '">');
    const sal = (c.salaires || []).slice(-1)[0] || { from: c.entree, brut: '' };
    const titles = ['Toi et ton contrat', 'Rémunération', 'Primes de l\'année', 'Astreinte', 'Bulletins de paie', 'Interventions d\'astreinte'];
    let body = '<div class="muted small">Étape ' + (step + 1) + ' sur ' + WIZ_N + '</div>';
    if (step === 0) body += '<div class="g2">' + h('prenom', 'Prénom') + h('nom', 'Nom') + '</div>' + h('entreprise', 'Entreprise') + fld('Date d\'entrée', '<input type="date" name="entree" value="' + esc(c.entree || '') + '">') +
      fld('Convention collective', '<select name="convention">' + Object.keys(L.CONVENTIONS).map(k => '<option value="' + esc(k) + '"' + (L.rules(c).key === k ? ' selected' : '') + '>' + esc(L.CONVENTIONS[k].nom) + '</option>').join('') + '</select>', 'Elle fixe les majorations, le contingent d\'heures sup et les congés d\'ancienneté. Tu la trouves sur ton bulletin de paie (ligne « Convention collective » ou IDCC).') +
      fld('Statut', '<select name="statut"><option value="etam"' + (c.statut === 'etam' ? ' selected' : '') + '>ETAM (employé, technicien, agent de maîtrise)</option><option value="cadre"' + (c.statut !== 'etam' ? ' selected' : '') + '>Ingénieur ou cadre</option></select>') +
      '<div class="g2">' + h('jourH', 'Journée de travail (h)', 'number', ' step="0.25"') + h('heuresMois', 'Heures mensuelles', 'number', ' step="0.01"') + '</div>';
    if (step === 1) body += fld('Salaire brut annuel (€)', '<input name="brut" type="number" step="100" value="' + esc(sal.brut) + '">', 'Celui de ton contrat ou de ta dernière augmentation. L\'historique se gère dans Réglages.') +
      fld('Depuis le', '<input type="date" name="from" value="' + esc(sal.from || c.entree || '') + '">') +
      '<div class="g2">' + h('transport', 'Remboursement transport (€ / mois)', 'number', ' step="0.01"') + h('mutuelle', 'Mutuelle, part salariale (€ / mois)', 'number', ' step="0.01"') + '</div>' +
      '<div class="g2">' + h('tauxCotis', 'Cotisations salariales (% du brut)', 'number', ' step="0.05"') + h('pasTaux', 'Taux de prélèvement à la source (%)', 'number', ' step="0.1"') + '</div>' +
      '<small class="muted">Navigo : l\'employeur rembourse au moins 50 % de l\'abonnement. Mutuelle : regarde la ligne « Complémentaire santé » de ton bulletin, colonne salarié.</small>';
    if (step === 2) body += '<p class="small">' + (L.rules(c).primeVacances ? 'Convention Syntec : une <b>prime de vacances</b> est obligatoire. Elle vaut au moins 10 % de la masse globale des indemnités de congés payés de l\'entreprise ; elle est souvent versée en mai ou juin, parfois intégrée à une autre prime. Vérifie sur tes bulletins ou demande aux RH.' : 'Selon ta convention ou ton entreprise, tu peux avoir une prime de vacances, un 13e mois ou une prime de fin d\'année.') + '</p>' +
      '<div class="g2">' + fld('Prime de vacances (€ brut)', '<input name="pvMontant" type="number" step="1" min="0">') + fld('Versée en', '<select name="pvMois">' + L.MOIS.map((x, k) => '<option value="' + (k + 1) + '"' + (k === 5 ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>') + '</div>' +
      '<div class="g2">' + fld('13e mois / prime de fin d\'année (€ brut)', '<input name="feMontant" type="number" step="1" min="0">') + fld('Versée en', '<select name="feMois">' + L.MOIS.map((x, k) => '<option value="' + (k + 1) + '"' + (k === 10 ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>') + '</div>' +
      '<small class="muted">Laisse vide si tu n\'en as pas. Elles seront ajoutées comme primes sur le prochain mois de paie concerné ; tu pourras les modifier dans Saisies → Primes.</small>';
    if (step === 3) body += '<div class="g2">' + h('primeJour', 'Prime par jour (€ brut)', 'number', ' step="0.5"') + h('primeMult', 'Coefficient week-end et férié', 'number', ' step="0.5"') + '</div>' + h('moi', 'Ton nom dans le planning') +
      '<small class="muted">Tes semaines d\'astreinte se saisissent ensuite dans Calendrier → « + Semaine ». Laisse la prime à 0 si tu n\'as pas d\'astreinte.</small>';
    if (step === 4) body += '<p class="small">Importe tes derniers bulletins en PDF, un par un : l\'appli lit le mois et les montants quand le format est reconnu, et garde le fichier dans Docs. Sinon, saisis les chiffres importants à la main : brut, heures sup, prime d\'astreinte, autres primes, transport, net payé, impôt prélevé, solde de congés.</p>' +
      '<div class="btns"><button type="button" class="btn pri" id="wImp">Importer un bulletin PDF</button><button type="button" class="btn" id="wMan">Saisir à la main</button></div><div id="wDone" class="small muted"></div>';
    if (step === 5) body += '<p class="small">Si tu suis déjà tes interventions d\'astreinte dans un tableur, copie les lignes (date, heure de début, heure de fin, temps réel, heures comptées, client, description…) et colle-les : l\'appli les reconnaît, avec ou sans ligne de titres. L\'heure réellement comptée est celle qui sert au calcul.</p>' +
      '<div class="btns"><button type="button" class="btn pri" id="wPaste">Coller mes interventions</button></div><p class="small muted">Ensuite, pense à télécharger tes rappels dans Réglages → Pointage et rappels.</p>';
    const f = openSheet(titles[step], body, async form => {
      const g = k => fv(form, k);
      if (step === 0) saveCfg({ prenom: g('prenom'), nom: g('nom'), entreprise: g('entreprise'), entree: g('entree') || c.entree, convention: g('convention'), statut: g('statut'), tauxHS1: '', tauxHS2: '', seuil25: '', contingent: '', dimTaux: '', jourH: +g('jourH') || 7, heuresMois: +g('heuresMois') || 151.67, signature: g('prenom') || c.signature });
      if (step === 1) { const s = (c.salaires || []).slice(); const nv = { from: g('from') || c.entree, brut: +g('brut') || 0 }; if (s.length <= 1) s.splice(0, 1, nv); else if (s[s.length - 1].from === nv.from) s[s.length - 1] = nv; else s.push(nv); saveCfg({ salaires: s, transport: +g('transport') || 0, mutuelle: +g('mutuelle') || 0, tauxCotis: +g('tauxCotis') || 22, pasTaux: +g('pasTaux') || 0 }); }
      if (step === 2) {
        const next = mo => { const t0 = L.monthOf(L.todayISO()), y = +t0.slice(0, 4), m = y + '-' + L.pad(+mo); return m >= t0 ? m : (y + 1) + '-' + L.pad(+mo); };
        if (+g('pvMontant')) await write('primes', newId('r'), { paie: next(g('pvMois')), montant: +g('pvMontant'), label: 'Prime de vacances', note: '' });
        if (+g('feMontant')) await write('primes', newId('r'), { paie: next(g('feMois')), montant: +g('feMontant'), label: 'Prime de fin d\'année', note: '' });
      }
      if (step === 3) saveCfg({ primeJour: +g('primeJour') || 0, primeMult: +g('primeMult') || 1, moi: g('moi') || c.moi });
      if (step >= WIZ_N - 1) { try { localStorage.removeItem(WIZ_KEY); } catch (e) { } toast('C\'est prêt ! Bon suivi.'); ui.view = 'home'; saveUI(); setTimeout(render, 50); return true; }
      setTimeout(() => openWizard(step + 1), 60); return true;
    });
    const save = f.querySelector('button[value=save]'); save.textContent = step >= WIZ_N - 1 ? 'Terminer' : 'Suivant';
    if (!step) { const w = document.createElement('div'); w.className = 'btns'; w.style.marginTop = '14px'; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t('Remplir depuis mon bulletin'); b.onclick = () => { closeSheet(); openQuick(); }; w.appendChild(b); f.querySelector('.sb').appendChild(w); }
    if (step) { const w = document.createElement('div'); w.className = 'btns'; w.style.marginTop = '14px'; const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '‹ Retour'; b.onclick = () => { closeSheet(); openWizard(step - 1); }; w.appendChild(b); f.querySelector('.sb').appendChild(w); }
    const q = s => f.querySelector(s);
    if (q('#wImp')) q('#wImp').onclick = async () => { const file = await pickFile('application/pdf,image/*'); if (!file) return; try { const mm = await importBulletin(file, ''); if (mm) q('#wDone').textContent = '✓ ' + L.monthLabel(mm) + ' importé. Tu peux en importer un autre.'; } catch (e) { toast(e.message, true); } };
    if (q('#wMan')) q('#wMan').onclick = () => { closeSheet(); openBulletin(L.addMonths(L.monthOf(L.todayISO()), -1)); };
    if (q('#wPaste')) q('#wPaste').onclick = () => { closeSheet(); openPaste(); };
  }
  function helpCard() {
    let w = null; try { w = localStorage.getItem(WIZ_KEY); } catch (e) { }
    return '<section class="card"><div class="ct">Aide</div><div class="btns"><button class="btn" data-act="tuto">Revoir le tutoriel</button><button class="btn" data-act="wizard">' + (w != null ? 'Reprendre l\'assistant de démarrage' : 'Assistant de démarrage') + '</button></div></section>';
  }

  function bindView() {
    const v = $('#view');
    v.onclick = ev => {
      const vw = ev.target.closest('[data-view]'); if (vw) { openViewer({ docId: vw.dataset.view }); return; }
      const t = ev.target.closest('[data-act],[data-edit]'); if (!t) return;
      if (t.dataset.edit) return openEdit(t.dataset.edit, t.dataset.id);
      const a = t.dataset.act, k = t.dataset.k;
      if (CAD && CAD.action(a, k)) return;
      if (FRAIS_ACTS.has(a)) { fraisAction(a, k, t); return; }
      if (POINT_ACTS.has(a)) { pointAction(a, k, t); return; }
      if (a === 'resetAll') { resetAll(); return; }
      if (/^push(On|Off|Test)$/.test(a)) { pushAction(a); return; }
      if (a === 'modDel') { ask('Retirer les modèles de cet appareil ? Tes données ne changent pas.', 'Retirer').then(async ok => { if (!ok) return; await IDB.del(MOD_KEY); MOD = null; render(); toast('Documents neutres rétablis'); }); return; }
      if (a === 'lang') { if (k !== L.LANG) I18N.setLang(k); return; }
      if (a === 'tuto') { openTuto(0); return; }
      if (a === 'syncOn' || a === 'syncNow' || a === 'syncOff' || a === 'syncGen' || a === 'syncShow') { syncAction(a); return; }
      if (a === 'geoHere' || a === 'notifPerm' || a === 'bkNow' || a === 'bkPass') { mobileAction(a); return; }
      if (a === 'wizard') { let w = 0; try { w = +localStorage.getItem(WIZ_KEY) || 0; } catch (e) { } openWizard(w); return; }
      if (a === 'loadDemo') { ask('Remplacer tes données actuelles par les données de démonstration ?', 'Charger la démo').then(ok => ok && loadDemo(true)); return; }
      if (a === 'goFrais') { ui.view = 'frais'; ui.ndfOpen = null; saveUI(); render(); return; }
      if (a === 'mprev' || a === 'mnext') { ui[k] = L.addMonths(ui[k], a === 'mprev' ? -1 : 1); render(); }
      else if (a === 'filter') { ui.filter = k; saveUI(); render(); }
      else if (a === 'rtab') { ui.recapTab = k; saveUI(); render(); }
      else if (a === 'gomonth') { ui.month = k; ui.recapTab = 'mois'; saveUI(); render(); $('#view').scrollTop = 0; }
      else if (a === 'copyMail') copyText($('#mailtxt').textContent);
      else if (a === 'expM') exportMonth(k).catch(e => toast('Export impossible : ' + (e && e.message || e), true));
      else if (a === 'editBul') openBulletin(k || ui.month);
      else if (a === 'addPlan') openForm('planning');
      else if (a === 'addSal') { const c = cfg(); const s = (c.salaires || []).concat([{ from: L.todayISO(), brut: (c.salaires || []).slice(-1)[0]?.brut || 0 }]); saveCfg({ salaires: s }); }
      else if (a === 'delSal') { const c = cfg(); const s = (c.salaires || []).slice().sort((x, y) => x.from < y.from ? -1 : 1); if (s.length < 2) return toast('Il faut garder au moins un salaire', true); s.splice(+k, 1); saveCfg({ salaires: s }); }
      else if (a === 'exportJSON') exportJSON();
      else if (a === 'exportCSV') exportCSV();
    };
    v.onchange = ev => {
      const t = ev.target;
      if (fraisChange(t)) return;
      if (notifChange(t)) return;
      if (convChange(t)) return;
      if (mobileChange(t)) return;
      if (t.dataset.abo) { const c0 = cfg(); const ab = Object.assign({}, (c0.abos || [])[0]); ab[t.dataset.abo] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; saveCfg({ abos: [ab].concat((c0.abos || []).slice(1)) }); return; }
      if (t.dataset.act === 'listMonth') { ui.listMonth = t.value; render(); }
      else if (t.dataset.act === 'globalPer') { ui.globalPer = t.value; render(); }
      else if (t.dataset.act === 'modImport') { const f = t.files[0]; t.value = ''; if (!f) return; if (f.size > 4e7) return toast('Fichier trop volumineux', true); f.text().then(x => { let o = null; try { o = JSON.parse(x); } catch (e) { } return importModele(o); }); }
      else if (t.dataset.act === 'import') { const f = t.files[0]; t.value = ''; importJSON(f); }
      else if (t.dataset.cfg) { const k = t.dataset.cfg; const val = t.type === 'number' ? +t.value : t.value; saveCfg({ [k]: val }); }
      else if (t.dataset.sal != null) { const c = cfg(); const s = (c.salaires || []).slice().sort((x, y) => x.from < y.from ? -1 : 1); s[+t.dataset.sal][t.dataset.f] = t.dataset.f === 'brut' ? +t.value : t.value; saveCfg({ salaires: s }); }
    };
  }
  function saveCfg(patch) { const c = Object.assign({}, cfg(), patch); S.cfg = c; render(); write('config', 'main', c).then(ok => ok && toast('Réglage enregistré')); }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); toast('Mail copié'); }
    catch (e) { const r = document.createRange(); r.selectNodeContents($('#mailtxt')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Texte sélectionné : copie-le avec le menu'); }
  }

  function ask(msg, okLabel) {
    return new Promise(res => {
      const d = $('#ask'); d.innerHTML = '<p>' + esc(msg) + '</p><div class="btns"><button class="btn" data-a="0">Annuler</button><button class="btn pri" data-a="1">' + esc(okLabel || 'OK') + '</button></div>';
      d.onclick = ev => { const b = ev.target.closest('[data-a]'); if (!b) return; d.close(); res(b.dataset.a === '1'); };
      d.oncancel = () => res(false);
      d.showModal();
    });
  }
  function askMulti(msg, btns) {
    return new Promise(res => {
      const d = $('#ask'); d.innerHTML = '<p>' + esc(msg) + '</p><div class="btns col">' + btns.map((b, i) => '<button class="btn' + (b.pri ? ' pri' : '') + '" data-i="' + esc(i) + '">' + esc(b.label) + '</button>').join('') + '</div>';
      d.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b) return; d.close(); res(btns[+b.dataset.i].v); };
      d.oncancel = () => res(null);
      d.showModal();
    });
  }
  const HS_AUTH_HELP = 'Une heure sup n\'est due que si ton employeur l\'a demandée ou autorisée avant, même implicitement (ou si la charge de travail confiée l\'imposait). Sans accord, c\'est du temps fait de ton plein gré : mieux vaut ne pas la compter.';
  // Demande si l'heure sup a été autorisée ; renvoie 'oui', 'non' (notée quand même), 'compte' (passer en temps de travail) ou null (annulé)
  async function hsAuthCheck(withCompte) {
    const a = await askMulti('Ton employeur a-t-il demandé ou autorisé cette heure sup avant que tu la fasses ?', [{ v: 'oui', label: 'Oui, elle est autorisée', pri: true }, { v: 'non', label: 'Non' }, { v: null, label: 'Annuler' }]);
    if (a !== 'non') return a;
    const btns = [{ v: null, label: 'Annuler' }, { v: 'non', label: 'La noter quand même' }];
    if (withCompte) btns.splice(1, 0, { v: 'compte', label: 'Mettre en temps de travail', pri: true });
    return askMulti('Sans accord de ton employeur, cette heure sup risque de ne pas être payée : elle passe pour du temps fait de ton plein gré. Tu peux la noter pour ton suivi, mais ce n\'est pas conseillé : fais-la d\'abord valider.', btns);
  }
  // ---------- Formulaires ----------
  const sheet = () => $('#sheet');
  function openSheet(title, body, onSave, onDelete) {
    const s = sheet();
    s.innerHTML = '<form method="dialog" class="sf"><header><button type="button" class="x" data-close aria-label="Fermer">×</button><h2>' + esc(title) + '</h2><button class="btn pri" value="save">Enregistrer</button></header><div class="sb">' + body + '</div>' + (onDelete ? '<footer><button type="button" class="btn danger" data-del>Supprimer</button></footer>' : '') + '</form>';
    const form = s.querySelector('form');
    // Un seul enregistrement à la fois : un deuxième appui pendant l'envoi ne recrée pas la ligne
    const sb = s.querySelector('header button[value=save]'); let saving = false;
    form.addEventListener('submit', async ev => {
      ev.preventDefault(); if (saving) return; saving = true; const lab = sb.textContent; sb.setAttribute('aria-busy', 'true'); sb.style.opacity = '.55'; sb.textContent = t('Enregistrement…');
      try { const r = await onSave(form); if (r !== false && form.isConnected) closeSheet(); }
      finally { saving = false; sb.removeAttribute('aria-busy'); sb.style.opacity = ''; sb.textContent = lab; }
    });
    s.querySelector('[data-close]').onclick = closeSheet;
    if (onDelete) s.querySelector('[data-del]').onclick = async () => { if (await ask('Supprimer cette ligne ?', 'Supprimer')) { await onDelete(); closeSheet(); } };
    s.showModal();
    return form;
  }
  function closeSheet() { sheet().close(); if (pendingRender) render(); }
  const fv = (f, n) => f.elements[n] ? f.elements[n].value.trim() : '';
  function parseDur(t) { // "1h30", "1:30", "1,5", "90min", "45" (min si >= 15 et pas d'unité ? non : heures)
    if (!t) return null; t = t.toLowerCase().replace(/\s/g, '').replace(',', '.');
    let m;
    if ((m = t.match(/^(\d+)h(\d{1,2})?(min)?$/))) return +m[1] * 60 + (+m[2] || 0);
    if ((m = t.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2];
    if ((m = t.match(/^(\d+)min$/))) return +m[1];
    if ((m = t.match(/^\d+(\.\d+)?$/))) return Math.round(parseFloat(t) * 60);
    return null;
  }
  const durStr = m => m == null ? '' : (Math.floor(m / 60) + 'h' + (m % 60 ? L.pad(m % 60) : ''));
  function plagesHTML(pl) {
    pl = pl && pl.length ? pl : [['', '']];
    return '<div class="plages">' + pl.map((p, i) => '<div class="pl"><input type="time" name="pa' + esc(i) + '" value="' + esc(p[0]) + '"><span>→</span><input type="time" name="pb' + esc(i) + '" value="' + esc(p[1]) + '"><button type="button" class="x" data-rmpl="' + esc(i) + '" aria-label="Retirer">×</button></div>').join('') + '</div><button type="button" class="link" data-addpl>+ Ajouter une plage</button>';
  }
  function readPlages(f) { const out = []; for (let i = 0; i < 10; i++) { if (!f.elements['pa' + i]) break; const a = f.elements['pa' + i].value, b = f.elements['pb' + i].value; if (a || b) out.push([a, b]); } return out; }
  const fld = (lab, inner, help) => '<label class="fld"><span>' + lab + '</span>' + inner + (help ? '<small>' + help + '</small>' : '') + '</label>';

  function openForm(kind, id) {
    if (kind === 'entries') { const e = S.entries[id]; return e.type === 'hs' ? formHS(id, e) : formAst(id, e); }
    if (kind === 'conges') return formConge(id, id ? S.conges[id] : null);
    if (kind === 'planning') return formPlan(id, id ? S.planning[id] : null);
    if (kind === 'primes') return formPrime(id, id ? S.primes[id] : null);
  }
  const openEdit = (kind, id) => openForm(kind, id);

  function wirePlages(f, onChange) {
    f.addEventListener('click', ev => {
      const add = ev.target.closest('[data-addpl]'), rm = ev.target.closest('[data-rmpl]');
      if (!add && !rm) return;
      const pl = readPlages(f);
      if (add) pl.push(['', '']); else { pl.splice(+rm.dataset.rmpl, 1); }
      f.querySelector('.plwrap').innerHTML = plagesHTML(pl); onChange();
    });
    f.addEventListener('input', ev => { if (/^p[ab]\d/.test(ev.target.name) || ev.target.name === 'date') onChange(ev); });
  }
  function paieAuto(f) { // le mois de paie suit la date tant qu'il n'a pas été modifié à la main
    const p = f.elements.paie, auto = () => L.payMonth(fv(f, 'date') || L.todayISO(), cfg()); let touched = p.value && p.value !== auto();
    const info = document.createElement('small'); info.className = 'warn'; p.parentElement.append(info);
    const say = () => {
      const d = fv(f, 'date') || L.todayISO(), m = L.monthOf(d), c = L.cloture(cfg(), m), nx = L.monthLabel(L.addMonths(m, 1));
      info.textContent = !c ? '' : d > c.date ? (p.value === m ? '' : 'Comptes arrêtés au ' + L.dayMonth(c.date) + ' : cette ligne passe sur ' + L.monthLabel(p.value || auto()) + '.') : L.todayISO() > c.date && p.value === m ? 'Comptes arrêtés au ' + L.dayMonth(c.date) + ' : choisis ' + nx + ' si cette ligne n\'était pas dans le récap envoyé.' : '';
    };
    p.addEventListener('input', () => { touched = true; say(); });
    f.elements.date.addEventListener('change', () => { if (!touched && f.elements.date.value) p.value = auto(); say(); }); say();
  }

  function formHS(id, e) {
    e = e || { date: L.todayISO(), plages: [['', '']], duree: null, desc: '' };
    const f = openSheet(id ? 'Modifier l\'heure sup' : 'Nouvelle heure sup',
      fld('Date', '<input type="date" name="date" required value="' + esc(e.date) + '">') +
      '<div class="fld"><span>Plages horaires</span><div class="plwrap">' + plagesHTML(e.plages) + '</div><small id="calcd"></small></div>' +
      fld('Durée retenue', '<input name="duree" inputmode="text" placeholder="ex. 1h, 1h30, 2" value="' + esc(durStr(e.duree)) + '">', 'C\'est cette durée qui compte. Par défaut : la durée des plages.') +
      '<div class="preview" id="hsprev"></div><p class="small pos" id="hsreste" style="margin:4px 0"></p><div class="quick"><button type="button" class="chip" data-q="exact">Durée exacte</button><button type="button" class="chip" data-q="down">Heure inférieure</button><button type="button" class="chip" data-q="up">Heure entamée</button></div>' +
      fld('Autorisée par ton employeur ?', '<select name="autorise">' + [['', 'À confirmer'], ['oui', 'Oui, demandée ou autorisée'], ['non', 'Non']].map(([v, l]) => '<option value="' + esc(v) + '"' + ((e.autorise ?? (id ? 'oui' : '')) === v ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>', HS_AUTH_HELP) +
      fld('Description', '<textarea name="desc" rows="3">' + esc(e.desc) + '</textarea>') +
      fld('Mois de paie', '<input type="month" name="paie" value="' + esc(L.payOf(e, cfg())) + '">', 'Change-le si la ligne doit partir sur un autre récap.'),
      async form => {
        const pl = readPlages(form); const auto = L.plagesMin(pl); const dur = parseDur(fv(form, 'duree')) ?? auto;
        if (!dur) { toast('Indique une plage ou une durée', true); return false; }
        const au = fv(form, 'autorise');
        if (au === 'non' && e.autorise !== 'non' && !(await ask('Sans accord de ton employeur, cette heure sup risque de ne pas être payée : elle passe pour du temps fait de ton plein gré. La noter quand même ?', 'La noter quand même'))) return false;
        const obj = { type: 'hs', autorise: au, date: fv(form, 'date'), plages: pl, duree: dur, desc: fv(form, 'desc'), source: e.source || 'appli', ...L.paieField(fv(form, 'date'), fv(form, 'paie'), cfg()) };
        const eid = id || newId('h'), av = id ? (dayBal(e.date).restes.find(r => r.ids.includes(id)) || {}).min : 0, neuf = resteHS(eid, obj.date, pl, dur);
        if (neuf > 0 && e.reste && neuf === av) obj.reste = e.reste; // même reste : on garde le choix déjà fait
        const ok = await write('entries', eid, obj); if (ok) { toast('Heure sup enregistrée'); if (neuf > 0 && !obj.reste) setTimeout(() => demandeReste(eid, obj, neuf), 60); } return ok !== false;
      }, id ? () => write('entries', id, null) : null);
    let durTouched = !!id;
    f.elements.duree.addEventListener('input', () => durTouched = true);
    const upd = () => { const m = L.plagesMin(readPlages(f)); $('#calcd').textContent = m ? 'Durée des plages : ' + L.fmtMin(m) : ''; if (!durTouched && m) f.elements.duree.value = durStr(m); gain(); };
    // Gain brut : récap du mois avec cette ligne, moins le récap sans elle
    const gain = () => {
      const du = parseDur(fv(f, 'duree')), dt = fv(f, 'date'), pm = fv(f, 'paie') || L.monthOf(dt || L.todayISO()), box = f.querySelector('#hsprev');
      const left = resteHS(id, dt, readPlages(f), du); f.querySelector('#hsreste').textContent = left > 0 ? 'Il reste ' + L.fmtMin(left) + ' : après l\'enregistrement, tu choisis de les garder ou de les oublier.' : '';
      if (!du || !dt) return box.textContent = '';
      const d0 = data(), rest = d0.entries.filter(x => x.id !== id), one = { id: id || 'zz-apercu', type: 'hs', date: dt, plages: readPlages(f), duree: du, paie: pm };
      const tot = es => { const r = L.monthRecap(pm, Object.assign({}, d0, { entries: es })); return r.montantHS + r.montantDim; }, g = tot(rest.concat([one])) - tot(rest);
      box.textContent = t('Gain estimé :') + ' ' + L.fmtEur(g) + ' ' + t('brut') + (L.dimRules(cfg()).dim && L.joursSpeciaux(one).length ? ' · ' + t('dimanche ou férié : majoré en plus') : '');
    };
    f.addEventListener('input', gain); f.addEventListener('change', gain);
    wirePlages(f, upd); paieAuto(f); upd();
    f.querySelector('.quick').onclick = ev => { const q = ev.target.dataset.q; if (!q) return; const m = L.plagesMin(readPlages(f)); if (!m) return; durTouched = true; f.elements.duree.value = durStr(q === 'exact' ? m : q === 'down' ? Math.max(60, Math.floor(m / 60) * 60) : Math.ceil(m / 60) * 60); gain(); };
  }

  function formAst(id, e) {
    e = e || { date: L.todayISO(), plages: [['', '']], statut: 'En cours', prio: 'Moyen', effMin: null, duree: null };
    const sel = (n, opts, v) => '<select name="' + esc(n) + '">' + opts.map(o => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + (v && !opts.includes(v) ? '<option selected>' + esc(v) + '</option>' : '') + '</select>';
    const f = openSheet(id ? 'Modifier l\'astreinte' : 'Nouvelle astreinte',
      '<div class="g2">' + fld('Statut', sel('statut', ['En cours', 'Terminé', '?'], e.statut)) + fld('Priorité', sel('prio', ['Basse', 'Moyen', 'Haute', 'Bloquant', 'Majeur', 'Planifiée'], e.prio)) + '</div>' +
      fld('Date', '<input type="date" name="date" required value="' + esc(e.date) + '">') +
      '<div class="fld"><span>Plage (début → fin)</span><div class="plwrap">' + plagesHTML(e.plages) + '</div></div>' +
      '<div class="g2">' + fld('Mon temps effectif', '<input name="eff" placeholder="ex. 35min, 1h15" value="' + esc(e.effMin != null ? durStr(e.effMin) : '') + '">') + fld('Heures comptées', '<input name="compt" type="number" min="0" step="1" value="' + esc(e.duree != null ? e.duree / 60 : '') + '">', 'Heure entamée = heure comptée') + '</div>' +
      fld('Client / site', '<input name="client" value="' + esc(e.client) + '">') +
      '<div class="g2">' + fld('Contact', '<input name="contact" value="' + esc(e.contact) + '">') + fld('Téléphone', '<input name="tel" inputmode="tel" value="' + esc(e.tel) + '">') + '</div>' +
      '<div class="g2">' + fld('Collègue', '<input name="collegue" value="' + esc(e.collegue) + '">') + fld('Ses heures', '<input name="collH" value="' + esc(e.collH) + '">') + '</div>' +
      fld('Description', '<textarea name="desc" rows="4">' + esc(e.desc) + '</textarea>') +
      fld('Mois de paie', '<input type="month" name="paie" value="' + esc(L.payOf(e, cfg())) + '">'),
      async form => {
        const effMin = parseDur(fv(form, 'eff')); const pl = readPlages(form);
        const eff = effMin ?? L.plagesMin(pl);
        let compt = fv(form, 'compt') !== '' ? +fv(form, 'compt') : Math.max(1, Math.ceil(eff / 60));
        if (!eff && !compt) { toast('Indique ton temps effectif', true); return false; }
        const obj = { type: 'astreinte', date: fv(form, 'date'), plages: pl, effMin: eff, duree: Math.round(compt * 60), statut: fv(form, 'statut'), prio: fv(form, 'prio'), client: fv(form, 'client'), contact: fv(form, 'contact'), tel: fv(form, 'tel'), collegue: fv(form, 'collegue'), collH: fv(form, 'collH'), desc: fv(form, 'desc'), source: e.source || 'appli', ...L.paieField(fv(form, 'date'), fv(form, 'paie'), cfg()) };
        const ok = await write('entries', id || newId('a'), obj); if (ok) toast('Astreinte enregistrée'); return ok !== false;
      }, id ? () => write('entries', id, null) : null);
    let comptTouched = !!id, effTouched = !!id;
    f.elements.compt.addEventListener('input', () => comptTouched = true);
    const updC = () => { if (comptTouched) return; const m = parseDur(fv(f, 'eff')); if (m) f.elements.compt.value = Math.max(1, Math.ceil(m / 60)); };
    f.elements.eff.addEventListener('input', () => { effTouched = true; updC(); });
    wirePlages(f, () => { if (!effTouched) { const m = L.plagesMin(readPlages(f)); if (m) f.elements.eff.value = durStr(m); } updC(); });
    paieAuto(f);
  }

  function demiOf(f) {
    if (f.elements.to.value && f.elements.to.value > f.elements.from.value) return '';
    return f.elements.duree.value === 'half' ? (f.elements.demiPart.value || 'matin') : '';
  }
  function formConge(id, c) {
    c = c || { from: L.todayISO(), to: L.todayISO(), kind: 'cp', demi: '', note: '' };
    const f = openSheet(id ? 'Modifier le congé' : 'Nouveau congé',
      fld('Type', '<select name="kind"><option value="cp"' + (c.kind === 'cp' ? ' selected' : '') + '>Congé payé</option><option value="special"' + (c.kind === 'special' ? ' selected' : '') + '>Congé spécial (mariage, événement familial…)</option><option value="autre"' + (c.kind === 'autre' ? ' selected' : '') + '>Autre absence (non décomptée)</option></select>') +
      '<div class="g2">' + fld('Du', '<input type="date" name="from" required value="' + esc(c.from) + '">') + fld('Au', '<input type="date" name="to" value="' + esc(c.to || c.from) + '">') + '</div>' +
      '<div class="fld"><span>Durée</span><div class="seg rad"><label><input type="radio" name="duree" value="full"' + (!c.demi ? ' checked' : '') + '>Journée entière</label><label><input type="radio" name="duree" value="half"' + (c.demi ? ' checked' : '') + '>Demi-journée</label></div><small id="dureeHelp"></small></div>' +
      '<div class="fld" id="demiWrap"><span>Quelle demi-journée ?</span><div class="seg rad"><label><input type="radio" name="demiPart" value="matin"' + (c.demi !== 'aprem' ? ' checked' : '') + '>Matin</label><label><input type="radio" name="demiPart" value="aprem"' + (c.demi === 'aprem' ? ' checked' : '') + '>Après-midi</label></div></div>' +
      '<div class="preview" id="cgprev"></div>' +
      fld('Note', '<input name="note" value="' + esc(c.note) + '">') +
      (id ? '<div class="fld"><span>Demande d\'autorisation d\'absence</span><div id="dmBox">' + (c.demande && S.docs[c.demande] ? '<div class="facok">✓ ' + esc(S.docs[c.demande].title) + '</div><button type="button" class="link" data-view="' + esc(c.demande) + '">Voir la demande signée</button>' : '<div class="facno">Pas encore de demande signée</div>') + '</div><div class="btns"><button type="button" class="btn sm pri" id="dmGen">Générer la demande (PDF)</button><button type="button" class="btn sm" id="dmUp">' + (c.demande ? 'Remplacer' : 'Joindre') + ' la demande signée</button></div><small>La demande regroupe les congés qui se suivent (ex. congés payés + jour de mariage).</small></div>' : '<small class="muted">Enregistre le congé pour générer ou joindre la demande.</small>'),
      async form => {
        const obj = Object.assign({}, c, { from: fv(form, 'from'), to: fv(form, 'to') || fv(form, 'from'), kind: fv(form, 'kind'), demi: demiOf(form), note: fv(form, 'note') });
        if (obj.to < obj.from) { toast('La date de fin est avant le début', true); return false; }
        if (obj.from !== obj.to) obj.demi = '';
        const ok = await write('conges', id || newId('c'), obj); if (ok) toast('Congé enregistré'); return ok !== false;
      }, id ? () => write('conges', id, null) : null);
    let wantHalf = !!c.demi;
    f.querySelectorAll('input[name=duree]').forEach(r => r.addEventListener('click', () => { if (!r.disabled) wantHalf = r.value === 'half'; }));
    const upd = () => {
      const to = fv(f, 'to'), from = fv(f, 'from');
      const multi = !!to && !!from && to > from;
      const half = f.querySelector('input[name=duree][value=half]');
      half.disabled = multi;
      (multi || !wantHalf ? f.querySelector('input[name=duree][value=full]') : half).checked = true;
      $('#dureeHelp').textContent = multi ? 'Plusieurs jours : journées entières. Pour une demi-journée, saisis-la à part.' : '';
      $('#demiWrap').hidden = multi || f.elements.duree.value !== 'half';
      const o = { from: fv(f, 'from'), to: fv(f, 'to') || fv(f, 'from'), kind: fv(f, 'kind'), demi: demiOf(f) };
      if (!o.from) return; const days = L.congeDays(o, cfg());
      const v = days.reduce((s, x) => s + x.val, 0), raw = days.reduce((s, x) => s + x.raw, 0);
      const fr = days.filter(x => L.ferie(x.date)).map(x => L.dayMonth(x.date) + ' ' + L.ferie(x.date));
      const ven = days.some(x => L.dow(x.date) === 5 && x.val > 0);
      $('#cgprev').innerHTML = o.kind === 'cp' ? '<b>' + esc(L.fmtJ(v)) + '</b> de congés payés décomptés' + (ven ? ' (vendredi compté ' + (o.demi ? cfg().demiVendredi : cfg().vendredi) + ' j)' : '') + (fr.length ? '<br><small>Férié non décompté : ' + esc(fr.join(', ')) + '</small>' : '') : '<b>' + esc(L.fmtJ(raw)) + '</b> d\'absence, solde de congés payés inchangé';
    };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
    f.elements.from.addEventListener('change', () => { if (!f.elements.to.value || f.elements.to.value < f.elements.from.value) f.elements.to.value = f.elements.from.value; upd(); });
    upd();
    if (id) {
      f.querySelector('#dmGen').onclick = () => genDemande(id);
      const dv = f.querySelector('[data-view]'); if (dv) dv.onclick = () => openViewer({ docId: dv.dataset.view });
      f.querySelector('#dmUp').onclick = async () => { try { const ids = congeGroup(id).map(x => x.id); if (await attachDemande(ids)) closeSheet(); } catch (e) { toast(e.message || String(e), true); } };
      getAssets().then(x => { if (!x) f.querySelector('#dmUp').hidden = true; });
    }
  }

  function formPlan(id, r) {
    const c = cfg();
    const names = [...new Set(arr(S.planning).map(x => x.holder).concat([c.moi]))].filter(Boolean);
    const startDef = (() => { const t = L.todayISO(); return L.addDays(t, (9 - L.dow(t)) % 7 || 7); })(); // prochain mardi
    r = r || { from: startDef, to: L.addDays(startDef, 6), holder: c.moi, note: '' };
    const f = openSheet(id ? 'Modifier la semaine' : 'Nouvelle semaine d\'astreinte',
      '<div class="g2">' + fld('Du', '<input type="date" name="from" required value="' + esc(r.from) + '">') + fld('Au (inclus)', '<input type="date" name="to" required value="' + esc(r.to) + '">') + '</div>' +
      fld('Qui a le téléphone', '<input name="holder" list="holders" required value="' + esc(r.holder) + '"><datalist id="holders">' + names.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist>') +
      '<div class="preview" id="plprev"></div>' + fld('Note', '<input name="note" value="' + esc(r.note) + '">'),
      async form => {
        const obj = { from: fv(form, 'from'), to: fv(form, 'to'), holder: fv(form, 'holder'), note: fv(form, 'note') };
        if (obj.to < obj.from) { toast('La date de fin est avant le début', true); return false; }
        const ok = await write('planning', id || newId('p'), obj); if (ok) toast('Planning enregistré'); return ok !== false;
      }, id ? () => write('planning', id, null) : null);
    const upd = () => { const a = fv(f, 'from'), b = fv(f, 'to'); if (!a || !b || b < a) return $('#plprev').textContent = ''; let n = 0, u = 0; for (let x = a; x <= b; x = L.addDays(x, 1)) { n++; u += L.primeUnits(x, c); } $('#plprev').innerHTML = n + ' jour' + (n > 1 ? 's' : '') + (fv(f, 'holder') === c.moi ? ' · prime ' + esc(L.fmtEur(u * c.primeJour)) : '') + '<br><small>Si deux semaines se chevauchent, le jour commun va à celle qui commence le plus tard.</small>'; };
    f.addEventListener('input', upd); f.elements.from.addEventListener('change', () => { if (!id) { f.elements.to.value = L.addDays(f.elements.from.value, 6); } upd(); }); upd();
  }

  function formPrime(id, p) {
    const m0 = L.monthOf(L.todayISO());
    p = p || { paie: m0, montant: '', label: 'Prime de fin d\'année', note: '' };
    const f = openSheet(id ? 'Modifier la prime' : 'Nouvelle prime exceptionnelle',
      fld('Libellé', '<input name="label" list="plabels" required value="' + esc(p.label) + '"><datalist id="plabels"><option value="Prime de fin d\'année"><option value="Prime d\'ancienneté"><option value="Prime de partage de la valeur"><option value="Prime exceptionnelle"></datalist>') +
      fld('Montant brut (€)', '<input type="number" name="montant" step="0.01" min="0" required inputmode="decimal" value="' + esc(p.montant) + '">') +
      fld('Mois de paie', '<input type="month" name="paie" required value="' + esc(p.paie) + '">', 'Choisis le mois du bulletin sur lequel la prime sera versée.') +
      '<div class="preview" id="prprev"></div>' +
      fld('Note', '<input name="note" value="' + esc(p.note) + '">'),
      async form => {
        const obj = { paie: fv(form, 'paie'), montant: +fv(form, 'montant') || 0, label: fv(form, 'label'), note: fv(form, 'note') };
        if (!obj.paie || !obj.montant) { toast('Indique le montant et le mois de paie', true); return false; }
        const ok = await write('primes', id || newId('r'), obj); if (ok) toast('Prime enregistrée'); return ok !== false;
      }, id ? () => write('primes', id, null) : null);
    const upd = () => { const v = +fv(f, 'montant') || 0; if (!v) return $('#prprev').textContent = ''; const c = cfg(); const net = v * (1 - (c.tauxCotis ?? 22) / 100) * (1 - (c.pasTaux ?? 0) / 100 * 1.03); $('#prprev').innerHTML = 'Environ <b>' + esc(L.fmtEur(net)) + '</b> net après impôt'; };
    f.addEventListener('input', upd); upd();
  }

  // ---------- Lecture d'un bulletin de paie PDF ----------
  // Regroupe le texte par ligne (même hauteur), puis lit les montants utiles.
  async function pdfLines(bytes) {
    await lib('pdfw'); const pdfjs = await lib('pdfjs'); pdfjs.GlobalWorkerOptions.workerSrc = LIB.pdfw[0];
    const pdf = await pdfjs.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
    const out = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const tc = await (await pdf.getPage(p)).getTextContent();
      const rows = [];
      for (const it of tc.items) {
        if (!it.str || !it.str.trim()) continue;
        const x = it.transform[4], y = it.transform[5];
        let r = rows.find(r => Math.abs(r.y - y) < 2.5);
        if (!r) rows.push(r = { y, its: [] });
        r.its.push({ x, s: it.str.trim() });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) out.push(r.its.sort((a, b) => a.x - b.x).map(i => i.s).join(' ').replace(/\s+/g, ' '));
    }
    return out;
  }
  const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function parseBulletin(lines) {
    const nums = s => (s.match(/-?\s?\d{1,3}(?: \d{3})*(?:[.,]\d+)?/g) || []).map(x => +x.replace(/\s/g, '').replace(',', '.'));
    const last = s => { const n = nums(s); return n.length ? n[n.length - 1] : null; };
    const r2 = v => Math.round(v * 100) / 100;
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const b = { hs25: 0, hs50: 0, prime: 0, autres: 0, retenues: 0 }, labels = []; let acompte = 0, netAvant = null, netPaye = null, found = 0;
    for (const raw of lines) {
      const l = norm(raw);
      let m;
      if (!b.mois && (m = l.match(/periode\s*:\s*([a-z]+)\s+(\d{4})/))) { const i = MOIS_FR.map(norm).indexOf(m[1]); if (i >= 0) b.mois = m[2] + '-' + String(i + 1).padStart(2, '0'); continue; }
      if (/^salaire de base\b/.test(l) && b.base == null) { b.base = last(raw); found++; continue; }
      if ((m = l.match(/^heures? supplementaires? (25|50)\s*%(.*)$/))) { const n = nums(raw.slice(raw.length - m[2].length)); if (n.length) { b['hs' + m[1]] = r2(b['hs' + m[1]] + n[0]); found++; } continue; }
      if (/^prime d'astreinte\b/.test(l)) { const v = last(raw); if (v != null) { b.prime = r2(b.prime + v); found++; } continue; }
      if (/^salaire brut\b/.test(l) && b.brut == null) { b.brut = last(raw); found++; continue; }
      if (/^prime de vacances\b/.test(l)) { const v = last(raw); if (v) b.primeVac = r2((b.primeVac || 0) + v); continue; }
      if (/navigo|remboursement (des )?(frais de )?transport|indemnite transport|forfait mobilite/.test(l)) { const v = last(raw); if (v) b.transport = r2((b.transport || 0) + v); continue; }
      if (/^(prime|gratification|bonus|13e mois|treizieme mois)\b/.test(l)) { const v = last(raw); if (v) { b.autres = r2(b.autres + v); labels.push(raw.replace(/[-\d\s.,%]+$/, '').trim()); } continue; }
      if (/^(saisie|retenue|opposition|pension alimentaire|avis a tiers)/.test(l)) { const v = last(raw); if (v) b.retenues = r2(b.retenues + Math.abs(v)); continue; }
      if (/^acompte\b/.test(l)) { const v = last(raw); if (v) acompte = r2(acompte + v); continue; }
      if (/^net a payer avant impot/.test(l) && netAvant == null) { netAvant = last(raw); found++; continue; }
      if (/^impot sur le revenu preleve a la source/.test(l) && b.pas == null) { const v = last(raw); b.pas = v == null ? 0 : Math.abs(v); continue; }
      if ((m = l.match(/net paye\s*:\s*([\d\s.,]+)\s*euros/))) { netPaye = last(m[1]); continue; }
      if (/^net paye\b/.test(l) && netPaye == null) { netPaye = last(raw); continue; }
      if (/^solde\b/.test(l) && b.cpSolde == null) { const n = (raw.replace(/(net pay|paiement).*$/i, '').match(/\d[\d ]*\.\d+/g) || []).map(x => +x.replace(/\s/g, '')); if (n.length) b.cpSolde = r2(n.reduce((a, c) => a + c, 0)); continue; }
    }
    if (netAvant != null) b.netAvant = r2(netAvant + acompte + b.retenues);
    if (netPaye != null) b.netPaye = r2(netPaye + acompte);
    b.autresLabel = labels.join(' + ');
    b.ok = found >= 3 && !!b.mois;
    return b;
  }


  // Informations de démarrage lues sur un bulletin : identité, employeur, contrat, convention, rémunération.
  // Tout est lu dans le navigateur ; les numéros sensibles (sécurité sociale, IBAN) sont ignorés.
  function parseSetup(lines) {
    const norm = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const nums = x => (x.match(/-?\s?\d{1,3}(?: \d{3})*(?:[.,]\d+)?/g) || []).map(v => +v.replace(/\s/g, '').replace(',', '.'));
    const title = x => x.toLowerCase().replace(/(^|[\s'-])([a-zà-ÿ])/g, (m, a, c) => a + c.toUpperCase());
    const o = {}; let apec = false, convLine = '';
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], l = norm(raw); let m;
      if (/##/.test(raw)) continue;
      if (!o.entreprise && i < 6 && /^[A-ZÀ-Ü0-9&'’ .,-]{3,}$/.test(raw.replace(/\s+\d+$/, '')) && !/bulletin|salaire|periode/.test(l) && !/^\d/.test(raw)) o.entreprise = raw.replace(/\s+\d+$/, '').trim();
      if (!o.entreprise && (m = raw.match(/^(?:employeur|raison sociale|soci[ée]t[ée]|entreprise)\s*:\s*(.+)$/i))) o.entreprise = m[1].trim();
      if (!o.nom && (m = raw.match(/\b(?:Monsieur|Madame|Mademoiselle|M\.|Mme)\s+([A-ZÀ-Ü][A-ZÀ-Ü'’-]+(?:\s+[A-ZÀ-Ü][A-ZÀ-Ü'’-]+)*)\s*$/))) {
        const w = m[1].split(/\s+/); o.nom = title(w.slice(0, Math.max(1, w.length - 1)).join(' ')); if (w.length > 1) o.prenom = title(w[w.length - 1]);
      }
      if (!o.nom && (m = raw.match(/^nom\s*:\s*(.+)$/i))) o.nom = title(m[1].trim());
      if (!o.prenom && (m = raw.match(/^pr[ée]nom\s*:\s*(.+)$/i))) o.prenom = title(m[1].trim());
      if (!o.entree && (m = l.match(/(?:date d'entree|entree le|entree|date d'anciennete)\s*:?\s*(\d{2})[\/.](\d{2})[\/.](\d{4})/))) o.entree = m[3] + '-' + m[2] + '-' + m[1];
      if (!o.statutTxt && (m = l.match(/(?:statut(?: professionnel)?|categorie)\s*:\s*([a-z .-]+)/))) o.statutTxt = m[1].trim();
      if (/^apec\b/.test(l)) apec = true;
      if (!convLine && (m = l.match(/convention collective\s*:?\s*(.+)$/))) convLine = m[1];
      if (/idcc\s*:?\s*\d{4}/.test(l) && !convLine) convLine = l;
      if (/^salaire de base\b/.test(l) && o.base == null) { const n = nums(raw); o.base = n[n.length - 1]; const h = n.find(v => v >= 100 && v <= 220); if (h) o.heuresMois = h; }
      if (/complementaire\s*-?\s*sante|mutuelle|frais de sante/.test(l) && o.mutuelle == null) { const n = nums(raw).filter(v => v > 0); if (n.length === 2) o.mutuelle = n[0]; else if (n.length >= 3) o.mutuelle = n[2]; }
      if (/navigo|remboursement (des )?(frais de )?transport|indemnite transport|forfait mobilite/.test(l) && o.transport == null) { const n = nums(raw); if (n.length) o.transport = n[n.length - 1]; }
      if (/^total des cotisations/.test(l) && o.cotis == null) { const n = nums(raw); if (n.length) o.cotis = n[0]; }
      if (/^salaire brut\b/.test(l) && o.brut == null) { const n = nums(raw); if (n.length) o.brut = n[n.length - 1]; }
      if (/^impot sur le revenu preleve a la source/.test(l) && o.pasTaux == null) { const n = nums(raw); if (n.length >= 3 && Math.abs(n[n.length - 2]) <= 50) o.pasTaux = Math.abs(n[n.length - 2]); }
    }
    const st = o.statutTxt || '';
    o.statut = /cadre|ingenieur/.test(st) && !/non[ -]?cadre/.test(st) ? 'cadre' : /etam|employe|technicien|maitrise|non[ -]?cadre/.test(st) ? 'etam' : apec ? 'cadre' : '';
    const cv = convLine;
    o.convention = /syntec|bureaux d'etudes|1486|ingenieurs[- ]conseils/.test(cv) ? 'syntec' : /metallurgie|3248/.test(cv) ? 'metallurgie' : cv ? 'autre' : '';
    o.conventionTxt = cv ? convLine.trim() : '';
    if (o.cotis && o.brut) { const t = Math.round(o.cotis / o.brut * 1000) / 10; if (t >= 8 && t <= 35) o.tauxCotis = t; }
    if (o.heuresMois) o.jourH = Math.round(o.heuresMois * 12 / 52 / 5 * 4) / 4;
    if (o.base) o.brutAnnuel = Math.round(o.base * 12);
    for (const k of ['mutuelle', 'transport']) if (o[k] != null && !(o[k] > 0 && o[k] < 1000)) delete o[k];
    return o;
  }

  // Démarrage rapide : on lit le dernier bulletin pour préremplir l'assistant
  function openQuick() {
    const f = openSheet('Démarrage rapide',
      '<p class="small">Importe ton dernier bulletin de salaire en PDF : l\'appli y lit ton nom, ton entreprise, ta date d\'entrée, ta convention collective, ton statut, ton salaire, ta mutuelle, ton transport et ton taux d\'impôt, puis préremplit l\'assistant. Tu vérifies et tu complètes ensuite.</p>' +
      '<p class="small muted">Le fichier est lu dans ton navigateur et rangé dans Docs : rien n\'est envoyé. Les numéros sensibles (sécurité sociale, IBAN) ne sont pas repris.</p>' +
      '<div class="btns"><button type="button" class="btn pri" id="qImp">Importer mon dernier bulletin (PDF)</button><button type="button" class="btn" id="qMan">Je préfère tout saisir</button></div>', async () => true);
    f.querySelector('button[value=save]').hidden = true;
    f.querySelector('#qMan').onclick = () => { closeSheet(); openWizard(0); };
    f.querySelector('#qImp').onclick = async () => {
      const file = await pickFile('application/pdf'); if (!file) return;
      if (!/pdf/i.test(file.type) && !/\.pdf$/i.test(file.name)) return toast('Il faut le PDF du bulletin', true);
      let lines = null; toast('Lecture du bulletin…');
      try { lines = await pdfLines(new Uint8Array(await file.arrayBuffer())); } catch (e) { }
      if (!lines || !lines.length) { toast('Bulletin illisible (PDF scanné ?) : on passe à la saisie', true); closeSheet(); return openWizard(0); }
      const o = parseSetup(lines), c = cfg(), patch = {};
      for (const k of ['prenom', 'nom', 'entreprise', 'entree', 'statut', 'convention', 'heuresMois', 'jourH', 'mutuelle', 'transport', 'tauxCotis', 'pasTaux']) if (o[k] !== undefined && o[k] !== '' && o[k] != null) patch[k] = o[k];
      if (patch.convention) Object.assign(patch, { tauxHS1: '', tauxHS2: '', seuil25: '', contingent: '', dimTaux: '' });
      if (patch.prenom) patch.signature = patch.prenom;
      if (o.brutAnnuel) patch.salaires = [{ from: o.entree || L.todayISO(), brut: o.brutAnnuel }];
      saveCfg(patch);
      let mm = null; try { mm = await importBulletin(file, ''); } catch (e) { }
      const R = L.rules(Object.assign({}, c, patch)), eur = v => L.fmtEur(v), nb = v => Number(v).toLocaleString(L.LOC);
      const item = (ok, lab, val) => '<li class="' + (ok ? 'ok' : 'ko') + '"><span>' + (ok ? '✓' : '✗') + '</span> <span>' + esc(lab) + '</span>' + (ok && val != null ? ' <b>' + esc(String(val)) + '</b>' : ok ? '' : ' <i>' + esc('à compléter') + '</i>') + '</li>';
      const list = '<ul class="found">' +
        item(!!(o.prenom || o.nom), 'Nom et prénom', [o.prenom, o.nom].filter(Boolean).join(' ')) +
        item(!!o.entreprise, 'Entreprise', o.entreprise) +
        item(!!o.entree, 'Date d\'entrée', o.entree ? o.entree.split('-').reverse().join('/') : null) +
        item(!!o.convention, 'Convention collective', o.convention ? R.nom : null) +
        item(!!o.statut, 'Statut', o.statut === 'cadre' ? 'Ingénieur ou cadre' : o.statut === 'etam' ? 'ETAM' : null) +
        item(!!o.brutAnnuel, 'Salaire brut annuel (base × 12)', o.brutAnnuel ? eur(o.brutAnnuel) : null) +
        item(!!o.heuresMois, 'Heures mensuelles', o.heuresMois ? nb(o.heuresMois) : null) +
        item(o.mutuelle != null, 'Mutuelle, part salariale', o.mutuelle != null ? eur(o.mutuelle) : null) +
        item(o.transport != null, 'Remboursement transport', o.transport != null ? eur(o.transport) : null) +
        item(!!o.tauxCotis, 'Cotisations salariales', o.tauxCotis ? nb(o.tauxCotis) + ' %' : null) +
        item(o.pasTaux != null, 'Taux de prélèvement à la source', o.pasTaux != null ? nb(o.pasTaux) + ' %' : null) +
        item(!!mm, 'Bulletin enregistré', mm ? L.monthLabel(mm) : null) + '</ul>';
      closeSheet();
      const g = openSheet('Ce que j\'ai trouvé', list + '<p class="small muted">Le salaire annuel est calculé avec 12 mois : si tu as un 13e mois ou des primes fixes, ajuste-le à l\'étape suivante. Tout reste modifiable dans Réglages.</p>', async () => { setTimeout(() => openWizard(0), 60); return true; });
      g.querySelector('button[value=save]').textContent = 'Vérifier et compléter';
    };
  }

  // Importe un bulletin (PDF ou photo) : enregistre le fichier, lit les montants et enregistre le bulletin du mois
  async function importBulletin(file, fallbackMonth) {
    let p = null;
    if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
      toast('Lecture du bulletin…');
      try { p = parseBulletin(await pdfLines(new Uint8Array(await file.arrayBuffer()))); } catch (e) { p = null; }
    }
    const mm = (p && p.mois) || fallbackMonth;
    if (!mm) { toast('Mois introuvable : choisis d\'abord le mois du bulletin', true); return null; }
    toast('Envoi du fichier…');
    const old = bulDoc(mm);
    const id = await uploadDoc(file, { kind: 'bulletin', mois: mm, title: 'Bulletin de paie ' + moisNom(mm).toLowerCase() + ' ' + mm.slice(0, 4), date: mm + '-01' });
    if (old && old.id !== id) { await write('docs', old.id, null); delete S.docs[old.id]; }
    if (p && p.ok) {
      const vals = { mois: mm };
      for (const k of ['base', 'brut', 'hs25', 'hs50', 'prime', 'autres', 'autresLabel', 'primeVac', 'transport', 'cpSolde', 'netAvant', 'pas', 'retenues', 'netPaye']) if (p[k] != null) vals[k] = p[k];
      const ok = await write('bulletins', mm, Object.assign({}, S.bulletins[mm] || {}, vals));
      if (ok === false) return mm;
      toast('Bulletin ' + moisNom(mm).toLowerCase() + ' ' + mm.slice(0, 4) + ' enregistré et rempli depuis le PDF');
    } else toast(p ? 'PDF enregistré, mais montants illisibles : remplis-les à la main' : 'Fichier enregistré : remplis les montants à la main', !p);
    return mm;
  }

  function openBulletin(m) {
    const b = S.bulletins[m] || { mois: m };
    const n = (k, lab, step) => fld(lab, '<input type="number" step="' + (step || '0.01') + '" name="' + esc(k) + '" value="' + esc(b[k] ?? '') + '">');
    const bd = bulDoc(m);
    const f = openSheet('Bulletin de paie',
      '<div class="fld"><span>Bulletin PDF</span><div id="bulBox">' + (bd ? '<div class="facok">✓ ' + esc(bd.title) + '</div>' : '<div class="facno">' + (m ? 'Pas encore de PDF pour ce mois' : 'Importe le PDF : le mois et les montants se remplissent tout seuls') + '</div>') + '</div><div class="btns">' + (bd ? '<button type="button" class="btn sm" id="bulView">Voir</button><button type="button" class="btn sm" id="bulDl2">Télécharger</button>' : '') + '<button type="button" class="btn sm pri" id="bulUp">' + (bd ? 'Remplacer le PDF' : 'Importer le PDF') + '</button></div></div>' +
      fld('Mois', '<input type="month" name="mois" required value="' + esc(m) + '">') +
      '<div class="g2">' + n('base', 'Salaire de base') + n('brut', 'Salaire brut') + '</div>' +
      '<div class="g2">' + n('hs25', 'HS ' + rate1() + ' % (heures)', '0.25') + n('hs50', 'HS ' + rate2() + ' % (heures)', '0.25') + '</div>' +
      n('prime', 'Prime d\'astreinte (€)') +
      '<div class="g2">' + n('autres', 'Autres primes (€)') + fld('Libellé', '<input name="autresLabel" value="' + esc(b.autresLabel || '') + '">') + '</div>' +
      '<div class="g2">' + n('primeVac', 'Prime de vacances (€)') + n('transport', 'Remboursement transport (€)') + '</div>' +
      n('mutuelle', 'Mutuelle, part salariale (€)') +
      n('cpSolde', 'Solde de congés total (N-1 + N)', '0.5') +
      '<div class="g2">' + n('netAvant', 'Net avant impôt (acomptes compris)') + n('pas', 'Impôt prélevé (€)') + '</div>' +
      '<div class="g2">' + n('retenues', 'Autres retenues (€)') + n('netPaye', 'Net payé total (€)') + '</div>',
      async form => {
        const mm = fv(form, 'mois'); if (!mm) return false;
        const num = k => fv(form, k) === '' ? '' : +fv(form, k);
        const obj = { mois: mm, base: num('base'), brut: num('brut'), hs25: num('hs25') || 0, hs50: num('hs50') || 0, prime: num('prime') || 0, autres: num('autres') || 0, autresLabel: fv(form, 'autresLabel'), primeVac: num('primeVac'), transport: num('transport'), mutuelle: num('mutuelle'), cpSolde: num('cpSolde'), netAvant: num('netAvant'), pas: num('pas'), retenues: num('retenues'), netPaye: num('netPaye') };
        if (mm !== m && S.bulletins[m]) await write('bulletins', m, null);
        const ok = await write('bulletins', mm, obj); if (ok) toast('Bulletin enregistré'); return ok !== false;
      }, S.bulletins[m] ? () => write('bulletins', m, null) : null);
    if (!f) return;
    const q = s => f.querySelector(s);
    if (q('#bulView')) q('#bulView').onclick = () => openViewer({ docId: bd.id });
    if (q('#bulDl2')) q('#bulDl2').onclick = () => dlDoc(bd);
    q('#bulUp').onclick = async () => {
      const file = await pickFile('application/pdf,image/*'); if (!file) return;
      const btn = q('#bulUp'); btn.disabled = true;
      try {
        const mm = await importBulletin(file, fv(f, 'mois') || m);
        if (mm) { closeSheet(); render(); openBulletin(mm); }
      } catch (e) { toast(e.message, true); } finally { btn.disabled = false; }
    };
  }

  // ---------- Export / import ----------
  async function offerFile(filename, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    if (window.OCNative) { // Android : enregistré dans Documents/Overclock puis menu de partage
      try { await window.OCNative.saveFile(filename, blob.type || mime || 'application/octet-stream', b64s(new Uint8Array(await blob.arrayBuffer()))); toast('Enregistré dans Documents/Overclock : ' + filename); } catch (e) { toast(e.message || String(e), true); }
      return;
    }
    const url = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = url; el.download = filename; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast('Fichier téléchargé : ' + filename);
  }

  function exportJSON() {
    const out = { version: 1, exporte: new Date().toISOString(), entries: S.entries, conges: S.conges, planning: S.planning, bulletins: S.bulletins, primes: S.primes, ndf: S.ndf, docs: S.docs, pointage: S.pointage, config: cfg() };
    offerFile('overclock-' + L.todayISO() + '.json', JSON.stringify(out, null, 1), 'application/json');
  }
  function exportCSV() {
    const { d, maj } = derived(); const q = csvCell;
    const lines = [['type', 'date', 'plages', 'duree_retenue_h', 'h25', 'h50', 'h_dimanche_ferie', 'mois_paie', 'client', 'collegue', 'statut', 'priorite', 'description'].join(';')];
    for (const e of d.entries.sort((a, b) => a.date < b.date ? -1 : 1)) { const r = maj.res[e.id] || {}; lines.push([e.type, e.date, (e.plages || []).map(p => p.join('-')).join(' / '), (e.duree / 60).toString().replace('.', ','), String(r.h25 || 0).replace('.', ','), String(r.h50 || 0).replace('.', ','), String(Math.round(((r.d1 || 0) + (r.d2 || 0)) * 100) / 100).replace('.', ','), e.paie, e.client, e.collegue, e.statut, e.prio, e.desc].map(q).join(';')); }
    lines.push('');
    lines.push(['conge', 'du', 'au', 'demi', 'jours_decomptes', 'note'].join(';'));
    for (const c of d.conges.sort((a, b) => a.from < b.from ? -1 : 1)) { const days = L.congeDays(c, d.cfg); lines.push([kindLabel[c.kind], c.from, c.to, c.demi, String(c.kind === 'cp' ? days.reduce((s, x) => s + x.val, 0) : days.reduce((s, x) => s + x.raw, 0)).replace('.', ','), c.note].map(q).join(';')); }
    offerFile('overclock-' + L.todayISO() + '.csv', '﻿' + lines.map(trCsv).join('\r\n'), 'text/csv');
  }
  async function importJSON(file) {
    if (!file) return;
    if (file.size > 300 * 1024 * 1024) return toast('Fichier trop volumineux (300 Mo maximum)', true);
    let o; try { o = JSON.parse(await file.text()); } catch (e) { return toast('Fichier JSON illisible', true); }
    if (o && o.format === 'overclock-modele') return importModele(o);
    if (o && o.format === 'overclock-backup') {
      const p = await askPass('Mot de passe de la sauvegarde', false); if (!p) return;
      toast('Déchiffrement…'); try { o = await decBackup(o, p); } catch (e) { return toast('Mot de passe incorrect ou fichier abîmé', true); }
    }
    const files = o && o.files && typeof o.files === 'object' && !Array.isArray(o.files) ? o.files : null;
    const mod = o && o.modele && o.modele.format === 'overclock-modele' ? o.modele : null;
    o = cleanData(o);
    const cols = COLS;
    const n = cols.reduce((s, c) => s + Object.keys(o[c] || {}).length, 0), nf = files ? Object.keys(files).length : 0;
    if (!(await ask('Importer ' + n + ' lignes' + (nf ? ' et ' + nf + (nf > 1 ? ' fichiers' : ' fichier') : '') + ' depuis ce fichier ?', 'Importer'))) return;
    if (nf) await restoreFiles(o.docs, files);
    if (mod) await importModele(mod);
    let i = 0;
    for (const c of cols) for (const [id, v] of Object.entries(o[c] || {})) { await write(c, id, v); if (++i % 20 === 0) { setStatus('Import ' + i + '/' + n, ''); await new Promise(r => setTimeout(r, 400)); } }
    if (o.cfg) await write('config', 'main', o.cfg);
    setStatus('Synchronisé', 'ok'); toast('Import terminé');
  }

  // ---------- Hauteur réelle de l'écran (barre du bas toujours visible) ----------
  function fitHeight() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if (h > 200) document.documentElement.style.setProperty('--app-h', Math.round(h) + 'px');
  }
  fitHeight();
  window.addEventListener('resize', fitHeight);
  window.addEventListener('orientationchange', () => setTimeout(fitHeight, 300));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitHeight);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(fitHeight, 100); });

  // ---------- Démo et réinitialisation ----------
  function loadDemo(announce) {
    if (syncOn()) { SYNC = { url: '', token: '', rev: 0, dirty: false, at: 0, err: '' }; cryptoKey = null; syncSave(); }
    const D = window.makeDemo(L);
    Object.assign(S, { entries: D.entries, conges: D.conges, planning: D.planning, bulletins: {}, primes: D.primes, ndf: D.ndf, docs: D.docs, pointage: D.pointage || {}, cfg: D.cfg });
    const { d, prime } = derived();
    for (let k = 3; k >= 1; k--) {
      const m = L.addMonths(L.monthOf(L.todayISO()), -k), r = L.monthRecap(m, d), pr = prime.prime[m] || 0, n = L.netMonth(d.cfg, m, r.montantHS, pr, 0);
      S.bulletins[m] = { mois: m, base: n.base, brut: n.brut, hs25: Math.round(r.h25), hs50: Math.round(r.h50), prime: pr, autres: 0, autresLabel: '', transport: n.transport, cpSolde: '', netAvant: n.netAvant, pas: n.pas, retenues: 0, netPaye: n.netPaye };
    }
    persist(); S.mode = 'local'; render();
    setStatus('Données de démonstration', 'warn');
    if (announce) toast('Données de démonstration chargées');
  }
  async function resetAll() {
    if (!(await ask('Effacer toutes les données et fichiers de cette appli sur cet appareil ? Pense à exporter avant si besoin.', 'Tout effacer'))) return;
    if (syncOn()) { SYNC = { url: '', token: '', rev: 0, dirty: false, at: 0, err: '' }; cryptoKey = null; syncSave(); toast('Synchronisation désactivée sur cet appareil'); }
    const demo = !!cfg().demo; // en quittant la démo, on garde les modèles d'entreprise déjà importés
    const m = L.monthOf(L.todayISO()) + '-01';
    Object.assign(S, { entries: {}, conges: {}, planning: {}, bulletins: {}, primes: {}, ndf: {}, docs: {}, pointage: {}, cfg: Object.assign({}, DEFAULT_CFG, { entree: m, salaires: [{ from: m, brut: 36000 }] }) });
    try { await IDB.clear(); if (demo && MOD) await IDB.put(MOD_KEY, { modele: MOD }); else MOD = null; } catch (e) { }
    persist(); ui.view = 'settings'; saveUI(); render();
    setStatus('Enregistré sur cet appareil', 'ok'); toast('Tout est effacé : commence par tes réglages');
    setTimeout(() => openQuick(), 400);
  }

  // ===================== Appli Android (Capacitor) et appli web installée (iPhone) =====================
  const NAT = window.OCNative || null;
  const LOCK_KEY = 'overclock-lock', LOCK_AFTER = 5 * 60 * 1000;
  // Secrets locaux (mot de passe des sauvegardes, position du bureau) : dans le coffre chiffré, jamais exportés ni synchronisés
  let SECRETS = {};
  const b64s = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  const unb64s = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64u = u8 => b64s(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => unb64s(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  let readyRes; const ready = new Promise(r => { readyRes = r; });

  // ---------- Stockage : coffre chiffré sur Android, localStorage dans le navigateur ----------
  async function nativeLoad() {
    let raw = null;
    try { raw = await NAT.load(); } catch (e) { toast('Lecture des données impossible : ' + (e.message || e), true); }
    if (raw) { try { const o = JSON.parse(raw); SECRETS = o && o.s && typeof o.s === 'object' ? clean(o.s, 1) || {} : {}; return o && o.d ? JSON.stringify(o.d) : null; } catch (e) { return null; } }
    try { return localStorage.getItem(KEY); } catch (e) { return null; } // données d'une version précédente : migrées au prochain enregistrement
  }
  function rawSave(json) {
    if (!NAT) { localStorage.setItem(KEY, json); return; }
    NAT.save('{"v":1,"d":' + json + ',"s":' + JSON.stringify(SECRETS) + '}')
      .then(() => { try { localStorage.removeItem(KEY); } catch (e) { } })
      .catch(e => toast('Enregistrement impossible : ' + (e.message || e), true));
    nativeAfter();
  }

  // ---------- Verrouillage ----------
  function lockCfg() { let o = null; try { o = JSON.parse(localStorage.getItem(LOCK_KEY) || 'null'); } catch (e) { } return o && typeof o === 'object' ? o : { on: !!NAT }; }
  const lockSave = o => { try { localStorage.setItem(LOCK_KEY, JSON.stringify(o)); } catch (e) { } };
  const needLock = () => { const lc = lockCfg(); return NAT ? lc.on !== false : !!(lc.on && lc.cred && window.PublicKeyCredential); };
  let unlocked = false, hiddenAt = 0, unlockWait = null, unlocking = false;
  function lockScreen(show) {
    let el = $('#lock');
    if (!el) {
      el = document.createElement('div'); el.id = 'lock';
      el.innerHTML = '<div class="lk"><div class="lkl">Overclock</div><p>Appli verrouillée</p><button class="btn pri" id="lkGo" type="button">Déverrouiller</button><p class="small muted" id="lkMsg"></p></div>';
      document.body.appendChild(el); el.querySelector('#lkGo').onclick = () => doUnlock();
    }
    document.body.classList.toggle('locked', show); el.hidden = !show;
  }
  async function doUnlock() {
    if (unlocking) return; unlocking = true;
    const lc = lockCfg(), msg = $('#lkMsg'); if (msg) msg.textContent = '';
    try {
      if (NAT) {
        const r = await NAT.unlock(t('Déverrouiller Overclock'), t('Empreinte, visage ou code du téléphone'));
        if (r && r.unavailable) toast('Aucun verrouillage d\'écran sur ce téléphone : active-en un pour protéger tes données', true);
        else if (!r || !r.ok) throw new Error((r && r.error) || '');
      } else if (lc.cred) {
        await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64u(lc.cred) }], userVerification: 'required', timeout: 60000 } });
      }
      unlocked = true; lockScreen(false);
      if (unlockWait) { const w = unlockWait; unlockWait = null; w(); }
    } catch (e) { if (msg) msg.textContent = t('Déverrouillage annulé. Appuie sur « Déverrouiller » pour réessayer.'); }
    finally { unlocking = false; }
  }
  function appLock() {
    if (!needLock()) { unlocked = true; return Promise.resolve(); }
    unlocked = false; lockScreen(true);
    const p = new Promise(r => { unlockWait = r; }); doUnlock(); return p;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (unlocked && hiddenAt && Date.now() - hiddenAt > LOCK_AFTER && needLock()) { unlocked = false; lockScreen(true); doUnlock(); }
  });
  async function passkeySetup(on) {
    if (!on) { lockSave({ on: false }); toast('Verrouillage désactivé'); render(); return; }
    let ok = false; try { ok = !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (e) { }
    if (!ok) { toast('Cet appareil ne propose pas Face ID, Touch ID ni empreinte pour le web', true); render(); return; }
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        rp: { name: 'Overclock' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'overclock', displayName: 'Overclock' },
        challenge: crypto.getRandomValues(new Uint8Array(32)), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
      lockSave({ on: true, cred: b64u(new Uint8Array(cred.rawId)) }); unlocked = true; toast('Verrouillage activé');
    } catch (e) { toast('Activation annulée', true); }
    render();
  }
  function lockCard() {
    const lc = lockCfg();
    if (NAT) return '<section class="card"><div class="ct">Verrouillage</div><label class="tgl"><input type="checkbox" data-lock="1"' + (lc.on !== false ? ' checked' : '') + '><span><b>Verrouiller l\'appli</b><small>Empreinte, visage ou code du téléphone, à l\'ouverture et après 5 min en arrière-plan</small></span></label>' +
      '<p class="small muted">Tes données sont aussi chiffrées dans le téléphone, avec une clé gardée par la puce de sécurité (Android Keystore).</p></section>';
    if (!window.PublicKeyCredential || !window.isSecureContext) return '';
    return '<section class="card"><div class="ct">Verrouillage</div><label class="tgl"><input type="checkbox" data-lock="1"' + (lc.on && lc.cred ? ' checked' : '') + '><span><b>Verrouiller avec Face ID, Touch ID ou l\'empreinte</b><small>À l\'ouverture et après 5 min en arrière-plan</small></span></label>' +
      '<p class="small muted">Utilise une clé d\'accès (passkey) de cet appareil. C\'est un verrou d\'écran : garde aussi un code sur ton téléphone pour protéger les données elles-mêmes.</p></section>';
  }

  // ---------- Notifications (Android) ----------
  const PT_NOTIF = [['in', 'arrivee', 'Pointer ton arrivée'], ['pause', 'pause', 'Pointer ta pause'], ['back', 'reprise', 'Pointer ta reprise'], ['out', 'depart', 'Pointer ton départ']];
  const openDay2 = d => L.dow(d) > 0 && L.dow(d) < 6 && !L.ferie(d);
  function upcoming(days, max) {
    const c = cfg(), h = hor(), out = [], now = new Date(), td = L.todayISO(), nowM = now.getHours() * 60 + now.getMinutes();
    const add = (d, hm, k, title, body, act) => { if (!hm || !/^\d{1,2}:\d{2}$/.test(hm)) return; if (d === td && L.toMin(hm) <= nowM) return; out.push({ d, hm, k, title: t(title), body: body ? t(body) : '', act }); };
    const { dayMap } = derived(), todayEv = ((S.pointage || {})[td] || {}).ev || [];
    for (let i = 0; i < days; i++) {
      const d = L.addDays(td, i), work = dayExpected(d) > 0, m = d.slice(0, 7);
      if (notifOn('pointage') && work) for (const [k, hk, lab] of PT_NOTIF) { if (d === td && todayEv.some(e => e.k === k)) continue; add(d, h[hk], k, '⏱ ' + lab, 'Touche « Pointer maintenant » pour l\'enregistrer à l\'heure réelle.', 'pt:' + k); }
      if (notifOn('hsDaily') && work && !(d === td && arr(S.entries).some(e => e.date === td))) add(d, h.soir, 'hs', 'Heures sup ou intervention d\'astreinte aujourd\'hui ?', 'Ouvre Overclock pour la noter.');
      if (notifOn('astreinte') && dayMap[d] === c.moi && (notifOn('astreinteWE') || (L.dow(d) > 0 && L.dow(d) < 6))) add(d, '08:30', 'ast', '📞 Astreinte : c\'est toi aujourd\'hui', '');
      if (notifOn('bulletin') && openDay2(d)) { let n = 0; for (let x = m + '-01'; x <= d; x = L.addDays(x, 1)) if (openDay2(x)) n++; if (n === (+c.bulletinJour || 5)) add(d, '10:00', 'bul', 'Importer ton bulletin de paie dans Overclock', ''); }
      if (notifOn('finMois') && d === L.addDays(L.addMonths(m, 1) + '-01', -5)) add(d, '10:00', 'fin', 'Fin du mois : notes de frais et congés à saisir ?', '');
    }
    return out.slice(0, max || 60);
  }
  let natT = 0, actTypesDone = false;
  function nativeAfter() { if (!NAT) return; clearTimeout(natT); natT = setTimeout(nativeSync, 1500); }
  async function nativeSync() {
    const N = NAT.notif;
    try {
      const perm = await N.checkPermissions();
      if (perm.display === 'granted') {
        if (!actTypesDone) { await N.registerActionTypes({ types: PT_NOTIF.map(([k]) => ({ id: 'pt-' + k, actions: [{ id: 'do', title: t('Pointer maintenant') }] })) }); actTypesDone = true; }
        const pend = await N.getPending(); if (pend.notifications.length) await N.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
        const list = upcoming(21).map((x, i) => {
          const [y, mo, da] = x.d.split('-').map(Number), [hh, mm] = x.hm.split(':').map(Number);
          const n = { id: 1000 + i, title: x.title, body: x.body, schedule: { at: new Date(y, mo - 1, da, hh, mm), allowWhileIdle: true }, smallIcon: 'ic_stat_overclock', extra: { act: x.act || '' } };
          if (x.act) n.actionTypeId = 'pt-' + x.act.slice(3);
          return n;
        });
        if (list.length) await N.schedule({ notifications: list });
      }
    } catch (e) { console.warn('notifications', e); }
    autoBackup();
  }
  async function notifAsk() { try { const r = await NAT.notif.requestPermissions(); if (r.display === 'granted') { toast('Notifications activées'); nativeAfter(); } else toast('Notifications refusées : active-les dans les réglages Android', true); } catch (e) { toast(e.message || String(e), true); } render(); }
  const nativeNotifHTML = () => '<button class="btn pri" data-act="notifPerm">Autoriser les notifications</button><p class="muted small">Sur ce téléphone, les rappels sont de vraies notifications, programmées pour les 3 semaines à venir et mises à jour à chaque ouverture. Les rappels de pointage ont un bouton « Pointer maintenant ». Rien n\'est envoyé à un serveur.</p>';

  // ---------- Actions : raccourcis, boutons de notification, adresse ?pt= ----------
  async function runAction(a) {
    await ready;
    const m = /^pt:(in|pause|wc|back|out)$/.exec(a || ''); if (!m) return;
    const ev = (((S.pointage || {})[L.todayISO()] || {}).ev || []), last = ev[ev.length - 1];
    if (last && last.k === m[1] && Math.abs(L.toMin(nowHM()) - L.toMin(last.t)) < 2) return; // double appui
    ui.view = 'home'; saveUI(); await ptPush(m[1]);
  }
  function urlAction() {
    try { const u = new URL(location.href), a = u.searchParams.get('pt'); if (!a) return; u.searchParams.delete('pt'); history.replaceState(null, '', u.pathname + u.search + u.hash); runAction('pt:' + a); } catch (e) { }
  }

  // ---------- Fichier partagé vers Overclock (Android : Partager → Overclock) ----------
  async function sharedFile(f) {
    await ready;
    if (!f || !f.data) return;
    const file = new File([unb64s(f.data)], String(f.name || 'document').slice(0, 120), { type: f.mime || 'application/octet-stream' });
    if (!/pdf|^image\//.test(file.type)) return toast('Format non pris en charge : PDF ou image uniquement', true);
    const k = await askMulti('Fichier reçu : ' + file.name + '. Où le ranger ?', [{ v: 'bulletin', label: 'Bulletin de paie', pri: /pdf/.test(file.type) }, { v: 'facture', label: 'Facture' }, { v: 'autre', label: 'Autre document' }, { v: null, label: 'Annuler' }]);
    if (!k) return;
    try {
      if (k === 'bulletin') { const mm = await importBulletin(file, ''); if (mm) { ui.view = 'docs'; render(); } return; }
      const id = await uploadDoc(file, { kind: k, title: file.name.replace(/\.[^.]+$/, '') }); toast('Document ajouté'); ui.view = 'docs'; render(); openDoc(id);
    } catch (e) { toast(e.message || String(e), true); }
  }

  // ---------- Rappel en arrivant au bureau (Android) ----------
  function geoCard() {
    if (!NAT) return '';
    const g = SECRETS.geo || {};
    return '<section class="card"><div class="ct">Rappel en arrivant au bureau</div><p class="small">Quand tu arrives au bureau ou que tu en pars (du lundi au vendredi), le téléphone t\'envoie une notification pour pointer. La position est vérifiée par le téléphone : Overclock ne l\'enregistre pas en dehors du coffre chiffré et ne l\'envoie nulle part.</p>' +
      (g.lat ? '<p class="small"><b>' + esc('Bureau enregistré') + '</b></p>' : '') +
      '<label class="tgl"><input type="checkbox" data-geo="on"' + (g.on ? ' checked' : '') + (g.lat ? '' : ' disabled') + '><span><b>Activé</b><small>Arrivée et départ</small></span></label>' +
      '<label class="fld"><span>Rayon autour du bureau</span><select data-geo="r">' + [100, 150, 250, 400].map(v => '<option value="' + v + '"' + ((+g.r || 150) === v ? ' selected' : '') + '>' + v + ' m</option>').join('') + '</select></label>' +
      '<button class="btn" data-act="geoHere">Je suis au bureau : enregistrer cette position</button>' +
      '<p class="small muted">Android demande l\'accès à la position « Toujours » : c\'est nécessaire pour être prévenu quand l\'appli est fermée.</p></section>';
  }
  async function geoApply() {
    const g = SECRETS.geo || {};
    try { if (g.on && g.lat) await NAT.geofence({ lat: g.lat, lng: g.lng, radius: +g.r || 150 }); else await NAT.geofenceOff(); }
    catch (e) { toast(t('Rappel de bureau indisponible') + (e && e.message ? ' : ' + e.message : ''), true); }
  }
  function geoChange(el) {
    if (!el.dataset.geo) return false;
    const g = Object.assign({}, SECRETS.geo || {}); if (el.dataset.geo === 'on') g.on = el.checked; else g.r = +el.value || 150;
    SECRETS.geo = g; persist(); geoApply(); return true;
  }
  async function geoHere() {
    toast('Recherche de ta position…');
    try {
      const p = await NAT.position(); if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) throw new Error('');
      SECRETS.geo = Object.assign({ r: 150 }, SECRETS.geo || {}, { lat: p.lat, lng: p.lng, on: true }); persist(); await geoApply(); toast('Bureau enregistré'); render();
    } catch (e) { toast('Position introuvable : autorise la localisation et réessaie', true); }
  }

  // ---------- Sauvegarde chiffrée (mot de passe, PBKDF2 600 000 + AES-256-GCM) ----------
  const fullExport = () => ({ version: 1, exporte: new Date().toISOString(), entries: S.entries, conges: S.conges, planning: S.planning, bulletins: S.bulletins, primes: S.primes, ndf: S.ndf, docs: S.docs, pointage: S.pointage, config: cfg() });
  async function passKey(pass, salt, use) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [use]);
  }
  // Fichiers joints (bulletins, factures, demandes de congé…) inclus dans la sauvegarde
  const FILE_TYPES = /^(application\/pdf|image\/(jpeg|png|webp|heic))$/;
  async function collectFiles() {
    const out = {}; let total = 0;
    for (const d of Object.values(S.docs || {})) {
      if (!d || !d.asset || out[d.asset]) continue;
      try { const b = await fetchAsset(d.asset); total += b.length; if (total > 200 * 1024 * 1024) break; out[d.asset] = { type: d.contentType || 'application/pdf', data: b64s(b) }; } catch (e) { }
    }
    return out;
  }
  // Recrée les fichiers sur cet appareil et renvoie les documents avec leurs nouveaux identifiants de fichier
  async function restoreFiles(docs, files) {
    if (!files || typeof files !== 'object' || !docs) return 0;
    const as = await getAssets(); if (!as) return 0;
    const done = {}; let n = 0;
    for (const d of Object.values(docs)) {
      const f = d && d.asset && Object.prototype.hasOwnProperty.call(files, d.asset) ? files[d.asset] : null;
      if (!f || typeof f.data !== 'string' || !FILE_TYPES.test(f.type || '') || f.data.length > 34 * 1024 * 1024) continue;
      if (!done[d.asset]) {
        let exists = false; try { await fetchAsset(d.asset); exists = true; } catch (e) { }
        if (exists) done[d.asset] = d.asset;
        else { try { const r = await as.upload(new Blob([unb64s(f.data)], { type: f.type }), { type: f.type }); done[d.asset] = r.id; n++; setStatus('Fichiers ' + n, ''); } catch (e) { continue; } }
      }
      d.asset = done[d.asset];
    }
    return n;
  }
  async function encBackup(pass, withFiles) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const body = fullExport(); if (withFiles) { toast('Ajout des fichiers joints…'); body.files = await collectFiles(); if (MOD) body.modele = MOD; }
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt, 'encrypt'), new TextEncoder().encode(JSON.stringify(body)));
    return JSON.stringify({ format: 'overclock-backup', v: 1, kdf: 'PBKDF2-SHA256', it: 600000, salt: b64s(salt), iv: b64s(iv), ct: b64s(new Uint8Array(ct)) });
  }
  async function decBackup(o, pass) {
    if (o.v !== 1 || o.it !== 600000 || typeof o.salt !== 'string' || typeof o.iv !== 'string' || typeof o.ct !== 'string') throw new Error('format');
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64s(o.iv) }, await passKey(pass, unb64s(o.salt), 'decrypt'), unb64s(o.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  }
  function askPass(title, confirm) {
    return new Promise(res => {
      let done = false;
      openSheet(title, fld('Mot de passe', '<input type="password" name="p1" autocomplete="' + (confirm ? 'new-password' : 'current-password') + '" maxlength="200">') +
        (confirm ? fld('Confirmer le mot de passe', '<input type="password" name="p2" autocomplete="new-password" maxlength="200">') + '<p class="small muted">Au moins 10 caractères. Garde-le : sans lui, la sauvegarde est illisible.</p>' : ''),
        async form => {
          const a = form.elements.p1.value, b = confirm ? form.elements.p2.value : a;
          if (!a || (confirm && a.length < 10)) { toast('Au moins 10 caractères', true); return false; }
          if (a !== b) { toast('Les deux mots de passe sont différents', true); return false; }
          done = true; res(a); return true;
        });
      sheet().addEventListener('close', () => { if (!done) res(null); }, { once: true });
    });
  }
  async function autoBackup() {
    if (!NAT || !SECRETS.bkPass || (SECRETS.bkAt && Date.now() - SECRETS.bkAt < 20 * 3600 * 1000)) return;
    try { await NAT.backup('overclock-' + L.todayISO() + '.ocbak', await encBackup(SECRETS.bkPass), 7); SECRETS.bkAt = Date.now(); persist(); }
    catch (e) { console.warn('sauvegarde', e); }
  }
  async function backupNow() {
    try {
      if (NAT) {
        if (!SECRETS.bkPass) { const p = await askPass('Mot de passe des sauvegardes', true); if (!p) return; SECRETS.bkPass = p; }
        toast('Chiffrement…'); const data = await encBackup(SECRETS.bkPass, true), name = 'overclock-' + L.todayISO() + '-complet.ocbak';
        await NAT.backup(name, data, 7); SECRETS.bkAt = Date.now(); persist();
        await NAT.saveFile(name, 'application/octet-stream', b64s(new TextEncoder().encode(data)));
        render(); return;
      }
      const p = await askPass('Mot de passe de la sauvegarde', true); if (!p) return;
      toast('Chiffrement…'); await offerFile('overclock-' + L.todayISO() + '.ocbak', await encBackup(p, true), 'application/octet-stream');
    } catch (e) { toast(e.message || String(e), true); }
  }
  async function backupPass() { const p = await askPass('Mot de passe des sauvegardes', true); if (!p) return; SECRETS.bkPass = p; SECRETS.bkAt = 0; persist(); toast('Mot de passe enregistré : sauvegarde automatique activée'); render(); }
  function backupCard() {
    const has = !!SECRETS.bkPass, last = SECRETS.bkAt ? new Date(SECRETS.bkAt).toLocaleString(L.LOC, { dateStyle: 'short', timeStyle: 'short' }) : '';
    return '<section class="card"><div class="ct">Sauvegarde chiffrée</div><p class="small">Un fichier protégé par un mot de passe : illisible sans lui, restaurable sur n\'importe quel appareil avec « Importer ».</p>' +
      (NAT ? (has ? '<p class="small">' + esc('Automatique chaque jour dans Documents/Overclock, les 7 dernières sont gardées' + (last ? ' · dernière : ' + last : '')) + '</p>' : '<p class="small warn">Choisis un mot de passe pour activer la sauvegarde automatique.</p>') : '') +
      '<div class="btns">' + (NAT ? '<button class="btn" data-act="bkPass">' + (has ? 'Changer le mot de passe' : 'Choisir un mot de passe') + '</button>' : '') + '<button class="btn" data-act="bkNow">' + (NAT ? 'Sauvegarder et envoyer' : 'Télécharger une sauvegarde chiffrée') + '</button></div>' +
      '<p class="small muted">' + (NAT ? 'Pour une copie hors du téléphone, « Sauvegarder et envoyer » propose Google Drive, ton e-mail, etc. ' : '') + (NAT ? 'La sauvegarde automatique contient tes saisies ; « Sauvegarder et envoyer » ajoute aussi les fichiers joints (bulletins, factures, demandes de congé).' : 'Elle contient tes saisies et les fichiers joints (bulletins, factures, demandes de congé).') + '</p></section>';
  }
  // Lien de téléchargement de l'appli Android, quand l'instance le propose (Cloudflare Pages)
  let apkVer = null;
  if (!NAT && location.protocol === 'https:') fetch('download/version.txt', { cache: 'no-store', credentials: 'same-origin' }).then(r => r.ok ? r.text() : null).then(v => { v = (v || '').trim(); if (/^v\d+\.\d+\.\d+$/.test(v)) { apkVer = v; if (ui.view === 'settings') render(); } }).catch(() => { });
  function apkCard() {
    if (NAT || !apkVer) return '';
    return '<section class="card"><div class="ct">Appli Android</div><p class="small">' + esc('Version ' + apkVer + ' : données chiffrées, verrouillage par empreinte, vraies notifications, rappel au bureau.') + '</p>' +
      '<a class="btn pri" href="download/overclock.apk" download>Télécharger l\'appli Android</a><p class="small muted">Sur ton téléphone Android : ouvre le fichier téléchargé et autorise l\'installation pour cette source. Les mises à jour s\'installent par-dessus, sans perte de données.</p></section>';
  }
  function mobileChange(el) { if (geoChange(el)) return true; if (el.dataset.lock) { if (NAT) { lockSave({ on: el.checked }); toast(el.checked ? 'Verrouillage activé' : 'Verrouillage désactivé'); } else passkeySetup(el.checked); return true; } return false; }
  async function mobileAction(a) {
    if (a === 'geoHere') return geoHere();
    if (a === 'notifPerm') return notifAsk();
    if (a === 'bkNow') return backupNow();
    if (a === 'bkPass') return backupPass();
  }
  if (NAT) {
    try {
      NAT.notif.addListener('localNotificationActionPerformed', e => { const a = e && e.notification && e.notification.extra && e.notification.extra.act; if (a && e.actionId === 'do') runAction(a); });
      NAT.onAction(a => runAction(a));
      NAT.onShared(f => sharedFile(f));
    } catch (e) { console.warn(e); }
  }

  // ---------- Démarrage ----------
  if (window.CADRAN) CAD = window.CADRAN({ L, S, ui, esc, arr, cfg, saveUI, render, toast, hor, ptCalc, dayBal, dayExpected, balances, reminders, sgn, PT_LBL, noteMissing, abosDus, dFr, derived, netFor, autresFor, primesOf, bulDoc, stat, rowHTML, vHome, vCal, vList, vTemps, vMonth, vGlobal, vStats, vFrais, vDocs, vSettings, openSheet, closeSheet, formHS, formAst, formConge, formPlan, formPrime, formLigne, openBulletin, addDoc, ptEdit, openPaste, rl });
  document.querySelector('nav').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; ui.view = b.dataset.v; saveUI(); render(); $('#view').scrollTop = 0; };
  $('#fab').onclick = () => {
    openSheet('Ajouter', '<div class="pick"><button type="button" data-k="hs"><b>Heure sup</b><small>Date, plages, durée retenue</small></button><button type="button" data-k="ast"><b>Astreinte</b><small>Intervention, heure entamée comptée</small></button><button type="button" data-k="cg"><b>Congé</b><small>Journée, demi-journée, période</small></button><button type="button" data-k="pl"><b>Semaine d\'astreinte</b><small>Qui a le téléphone</small></button><button type="button" data-k="pr"><b>Prime exceptionnelle</b><small>Prime de fin d\'année, ancienneté…</small></button></div>', () => false);
    sheet().querySelector('header .pri').hidden = true;
    sheet().querySelector('.pick').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; sheet().close(); const k = b.dataset.k; if (k === 'hs') formHS(); else if (k === 'ast') formAst(); else if (k === 'cg') formConge(); else if (k === 'pr') formPrime(); else formPlan(); };
  };
  sheet().addEventListener('close', () => { if (pendingRender) render(); });

  (async () => {
    await appLock();
    const hadCache = loadLocal(NAT ? await nativeLoad() : undefined); S.mode = 'local';
    render();
    if (!hadCache) loadDemo(false); else { S.mode = 'local'; render(); }
    setStatus(cfg().demo ? 'Données de démonstration' : 'Enregistré sur cet appareil', cfg().demo ? 'warn' : 'ok');
    loadModele(); pushStart();
    if (syncOn()) { setStatus('Synchronisation…', 'ok'); syncPull(); }
    { let off = false; try { off = localStorage.getItem(TUTO_KEY) === 'off'; } catch (e) { } if (!off && cfg().demo) setTimeout(() => { if (!$('#sheet').open) openTuto(0); }, 500); }
    readyRes(); urlAction();
    if (NAT) { nativeAfter(); if (SECRETS.geo && SECRETS.geo.on) geoApply(); try { if (!localStorage.getItem('overclock-np')) { localStorage.setItem('overclock-np', '1'); setTimeout(notifAsk, 1200); } } catch (e) { } }
  })();
})();
