// ===== Application =====
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEFAULT_CFG = { salaires: [{ from: '2024-01-01', brut: 36000 }], primeJour: 10, primeMult: 2, cpMois: 2.5, vendredi: 2, demiVendredi: 1, entree: '2024-01-01', seuil25: 8, heuresMois: 151.67, signature: '', moi: L.LANG === 'en' ? 'Me' : 'Moi', cpDepart: 0, tauxCotis: 22, exoHS: 11.31, transport: 0, pasTaux: 0, nom: '', prenom: '', entreprise: '', remiseA: '', abos: [] };
  const S = { entries: {}, conges: {}, planning: {}, bulletins: {}, primes: {}, ndf: {}, docs: {}, cfg: null, loaded: {}, mode: 'init' };
  const ui = { view: 'home', month: L.monthOf(L.todayISO()), filter: 'all', listMonth: '', recapTab: 'mois', calMonth: L.monthOf(L.todayISO()), globalPer: 'all' };
  try { const u = JSON.parse(sessionStorage.getItem('overclock-ui') || 'null'); if (u) Object.assign(ui, u, { month: ui.month, calMonth: ui.calMonth }); } catch (e) { }
  const saveUI = () => { try { sessionStorage.setItem('overclock-ui', JSON.stringify({ view: ui.view, filter: ui.filter, recapTab: ui.recapTab })); } catch (e) { } };

  const cfg = () => Object.assign({}, DEFAULT_CFG, S.cfg || {});
  const arr = o => Object.entries(o).map(([id, v]) => Object.assign({ id }, v));
  const data = () => ({ entries: arr(S.entries), conges: arr(S.conges), planning: arr(S.planning), primes: arr(S.primes || {}), bulletins: S.bulletins, cfg: cfg() });
  const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- Stockage local (localStorage) ----------
  const KEY = 'overclock-data';
  let saveT = 0;
  function persist() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ entries: S.entries, conges: S.conges, planning: S.planning, bulletins: S.bulletins, primes: S.primes, ndf: S.ndf, docs: S.docs, cfg: S.cfg })); } catch (e) { toast('Stockage du navigateur plein : exporte et nettoie tes données', true); } }, 150); }
  function loadLocal() { try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c) { Object.assign(S, c); return true; } } catch (e) { } return false; }
  function setStatus(txt, kind) { const el = $('#status'); el.textContent = txt; el.dataset.kind = kind || ''; }
  async function write(col, id, obj) {
    if (obj && typeof obj === 'object' && 'id' in obj) { obj = Object.assign({}, obj); delete obj.id; }
    if (col === 'config') S.cfg = obj; else if (obj === null) delete S[col][id]; else S[col][id] = obj;
    persist(); if (!$('#sheet').open) render(); else pendingRender = true;
    return true;
  }
  let rq = 0; function scheduleRender() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; if (!$('#sheet').open) render(); else pendingRender = true; }); }
  let pendingRender = false;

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
    const est = L.netMonth(d.cfg, m, rec.montantHS, prime.prime[m] || 0, autresFor(m));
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
    const R = { home: vHome, list: vList, recap: vRecap, stats: vStats, frais: vFrais, docs: vDocs, cal: vCal, settings: vSettings }[ui.view] || vHome;
    pendingCharts = [];
    v.innerHTML = R(); bindView();
    if (ui.view === 'stats') { drawCharts(); chartRO.disconnect(); chartRO.observe(v); }
    if (ui.view === 'recap' && ui.recapTab === 'mois') loadExcel().catch(() => { });
  }

  function monthNav(id, m) {
    return '<div class="mnav"><button data-act="mprev" data-k="' + id + '" aria-label="Mois précédent">‹</button><span>' + esc(L.monthLabel(m)) + '</span><button data-act="mnext" data-k="' + id + '" aria-label="Mois suivant">›</button></div>';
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
    return monthNav('month', m) +
      '<section class="card hero"><div class="hl">Heures majorées · paie de ' + esc(L.monthLabel(m)) + '</div>' +
      '<div class="grid2">' + stat('à 25 %', L.fmtH(rec.h25), L.fmtEur(rec.h25 * rec.eur25)) + stat('à 50 %', L.fmtH(rec.h50), L.fmtEur(rec.h50 * rec.eur50)) + '</div>' +
      '<div class="hrow"><span>Dont heures sup ' + esc(L.fmtH(rec.hHS)) + ' · astreinte ' + esc(L.fmtH(rec.hAst)) + '</span></div>' +
      (bul ? '<div class="hrow muted">Bulletin : ' + esc(L.fmtH(bul.hs25 || 0)) + ' à 25 % · ' + esc(L.fmtH(bul.hs50 || 0)) + ' à 50 %</div>' : '') + '</section>' +
      '<div class="grid2">' +
      stat('Prime d\'astreinte', L.fmtEur(pr), (prime.days[m] || 0) + ' j de téléphone' + (bul ? ' · payé ' + L.fmtEur(bul.prime || 0) : ' · estimée')) +
      (() => { const n = L.netMonth(c, m, rec.montantHS, pr, autresFor(m)); const reel = bul && bul.netPaye !== undefined && bul.netPaye !== '' ? +bul.netPaye : null; return reel != null ? stat('Net payé', L.fmtEur(reel), 'bulletin · estimé ' + L.fmtEur(n.netPaye), 'acc') : stat('Net estimé', L.fmtEur(n.netPaye), 'brut ' + L.fmtEur(n.brut) + ' · après impôt', 'acc'); })() +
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
    return '<button class="row" data-edit="entries" data-id="' + esc(e.id) + '"><span class="tag t-' + e.type + '">' + esc(typeLabel[e.type]) + '</span><span class="rm"><b>' + esc(L.dayMonth(e.date) + '/' + e.date.slice(2, 4)) + (pl ? ' · ' + esc(pl) : '') + '</b><small>' + esc(desc || '') + '</small></span><span class="rv">' + esc(L.fmtMin(e.duree || 0)) + (e.type === 'astreinte' && e.effMin != null ? '<small>eff. ' + esc(L.fmtMin(e.effMin)) + '</small>' : '') + '</span></button>';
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
    const chip = (k, l) => '<button class="chip ' + (ui.filter === k ? 'on' : '') + '" data-act="filter" data-k="' + k + '">' + l + '</button>';
    let html = '<div class="chips">' + chip('all', 'Tout') + chip('hs', 'Heures sup') + chip('astreinte', 'Astreintes') + chip('conge', 'Congés') + chip('prime', 'Primes') + '</div>' +
      '<label class="sel">Mois de paie <select data-act="listMonth"><option value="">Tous</option>' + months.map(m => '<option value="' + m + '"' + (m === ui.listMonth ? ' selected' : '') + '>' + esc(L.monthLabel(m)) + '</option>').join('') + '</select></label>';
    html += '<div class="muted small">' + items.length + ' ligne' + (items.length > 1 ? 's' : '') + '</div>';
    let cur = '';
    for (const e of items) { const m = L.monthOf(e.date); if (m !== cur) { cur = m; html += '<h3 class="mh">' + esc(L.monthLabel(m)) + '</h3>'; } html += rowHTML(e); }
    return html;
  }

  function vRecap() {
    const seg = '<div class="seg"><button data-act="rtab" data-k="mois" class="' + (ui.recapTab === 'mois' ? 'on' : '') + '">Par mois</button><button data-act="rtab" data-k="global" class="' + (ui.recapTab === 'global' ? 'on' : '') + '">Global</button></div>';
    return seg + (ui.recapTab === 'global' ? vGlobal() : vMonth());
  }
  function vMonth() {
    const { d, prime } = derived(); const m = ui.month, rec = L.monthRecap(m, d), c = d.cfg;
    const cpM = L.cpLedger(d.conges, c, m);
    const bul = S.bulletins[m];
    const pr = prime.prime[m] || 0;
    let html = monthNav('month', m);
    html += '<section class="card"><div class="grid3">' + stat('à 25 %', L.fmtH(rec.h25), L.fmtEur(rec.h25 * rec.eur25)) + stat('à 50 %', L.fmtH(rec.h50), L.fmtEur(rec.h50 * rec.eur50)) + stat('Prime astreinte', L.fmtEur(pr), (prime.days[m] || 0) + ' j') + '</div>' +
      '<div class="hrow muted">Taux horaire ' + esc(rec.taux.toLocaleString(L.LOC)) + ' € · HS 25 % ' + esc(rec.eur25.toLocaleString(L.LOC)) + ' € · HS 50 % ' + esc(rec.eur50.toLocaleString(L.LOC)) + ' €</div>' +
      '<div class="hrow"><b>Total variable estimé : ' + esc(L.fmtEur(rec.montantHS + pr)) + '</b></div></section>';
    // salaire du mois
    {
      const n = L.netMonth(c, m, rec.montantHS, pr, autresFor(m));
      const bv = k => bul && bul[k] !== undefined && bul[k] !== '' ? +bul[k] : null;
      const line = (lab, v, bvv, cls) => '<tr class="' + (cls || '') + '"><td>' + lab + '</td><td>' + esc(L.fmtEur(v)) + '</td><td>' + (bvv == null ? '—' : esc(L.fmtEur(bvv))) + '</td></tr>';
      html += '<section class="card"><div class="ct">Salaire du mois</div><table class="cmp"><thead><tr><th></th><th>Estimé</th><th>Bulletin</th></tr></thead><tbody>' +
        line('Salaire de base', n.base, bv('base')) + line('Heures sup', rec.montantHS, null) + line('Prime d\'astreinte', pr, bv('prime')) + (() => { const pl = primesOf(m); if (pl.length) return pl.map((p, i) => line(esc(p.label || 'Prime exceptionnelle'), +p.montant || 0, i === pl.length - 1 && bul ? +bul.autres || 0 : null)).join(''); return bul && +bul.autres ? line(esc(bul.autresLabel || 'Autres primes'), +bul.autres, +bul.autres) : ''; })() +
        line('<b>Brut</b>', n.brut, bv('brut'), 'tot') + line('Cotisations salariales', -n.cotis, null) + line('Remboursement transport', n.transport, null) +
        line('<b>Net avant impôt</b>', n.netAvant, bv('netAvant'), 'tot') + line('Impôt à la source (' + esc(String(c.pasTaux).replace('.', ',')) + ' %)', -n.pas, bv('pas') == null ? null : -bv('pas')) + (bv('retenues') ? line('Autres retenues', 0, -bv('retenues')) : '') +
        line('<b>Net payé</b>', n.netPaye, bv('netPaye'), 'tot big') + '</tbody></table>' +
        '<div class="muted small">Estimation (cotisations ≈ ' + esc(String(c.tauxCotis).replace('.', ',')) + ' % du brut, avec la réduction de cotisations sur les heures sup). Les congés et absences du mois peuvent la décaler de quelques dizaines d\'euros.' + (bul && (bul.base || bul.brut) ? '' : '') + '</div></section>';
    }
    // bulletin
    const cmp = (lab, a, b, f) => { const diff = b == null ? null : a - b; return '<tr><td>' + lab + '</td><td>' + esc(f(a)) + '</td><td>' + (b == null ? '—' : esc(f(b))) + '</td><td class="' + (diff ? (Math.abs(diff) > 1e-6 ? 'ko' : '') : 'okc') + '">' + (diff == null ? '' : Math.abs(diff) < 1e-6 ? '✓' : esc((diff > 0 ? '+' : '') + f(diff))) + '</td></tr>'; };
    const cpNow = cpM.total;
    html += '<section class="card"><div class="ct">Calculé vs bulletin <button class="link" data-act="editBul" data-k="' + m + '">' + (bul ? 'Modifier' : 'Saisir le bulletin') + '</button></div>' +
      '<table class="cmp"><thead><tr><th></th><th>Calculé</th><th>Bulletin</th><th>Écart</th></tr></thead><tbody>' +
      cmp('HS 25 %', rec.h25, bul ? +bul.hs25 || 0 : null, L.fmtH) + cmp('HS 50 %', rec.h50, bul ? +bul.hs50 || 0 : null, L.fmtH) + cmp('Prime astreinte', pr, bul ? +bul.prime || 0 : null, L.fmtEur) + cmp('Solde congés', cpNow, bul && bul.cpSolde != null && bul.cpSolde !== '' ? +bul.cpSolde : null, L.fmtJ) +
      '</tbody></table>' + (bul ? '<div class="muted small">Brut du bulletin : ' + esc(L.fmtEur(+bul.brut || 0)) + (bul.autres ? ' · ' + esc(bul.autresLabel || 'Autres primes') + ' : ' + esc(L.fmtEur(+bul.autres)) : '') + '</div>' : '<div class="muted small">Le bulletin de ce mois arrive en général au début du mois suivant.</div>') + '</section>';
    // semaines
    html += '<section class="card"><div class="ct">Détail par semaine</div>';
    if (!rec.weeks.length) html += '<p class="muted">Aucune heure sur ce mois de paie.</p>';
    for (const w of rec.weeks) {
      html += '<div class="wk"><div class="wh"><span>Semaine du ' + esc(L.dayMonth(w.week)) + '</span><span>' + esc(L.fmtH(w.h25 + w.h50)) + ' · <i>' + esc(L.fmtH(w.h25)) + ' à 25 %' + (w.h50 ? ' + ' + esc(L.fmtH(w.h50)) + ' à 50 %' : '') + '</i></span></div>' + w.items.map(rowHTML).join('') + '</div>';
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
    const start = L.monthOf(c.entree), end = L.monthOf(L.todayISO());
    const months = []; for (let m = start; m <= end; m = L.addMonths(m, 1)) months.push(m);
    const extra = Object.keys(S.bulletins).concat(d.entries.map(e => e.paie)).filter(m => m && !months.includes(m)); months.push(...new Set(extra)); months.sort();
    const pers = [...new Set(months.map(L.periodOf))];
    const sel = ui.globalPer;
    const shown = months.filter(m => sel === 'all' || L.periodOf(m) === +sel).reverse();
    const cpAll = L.cpLedger(d.conges, c, end, true);
    let T = { h25: 0, h50: 0, eur: 0, pc: 0, pp: 0, b25: 0, b50: 0, cp: 0, ne: 0, nr: 0 };
    let rows = '';
    for (const m of shown) {
      const r = L.monthRecap(m, d), b = S.bulletins[m], pc = prime.prime[m] || 0;
      const nn = L.netMonth(c, m, r.montantHS, pc, autresFor(m)), nreel = b && b.netPaye !== undefined && b.netPaye !== '' ? +b.netPaye : null;
      T.ne += nn.netPaye; T.nr += nreel != null ? nreel : 0;
      T.h25 += r.h25; T.h50 += r.h50; T.eur += r.montantHS; T.pc += pc; T.pp += b ? +b.prime || 0 : 0; T.b25 += b ? +b.hs25 || 0 : 0; T.b50 += b ? +b.hs50 || 0 : 0; T.cp += cpAll.byMonth[m] || 0;
      rows += '<tr data-act="gomonth" data-k="' + m + '"><td>' + esc(L.MOIS_C[+m.slice(5) - 1] + ' ' + m.slice(2, 4)) + '</td><td>' + esc(L.fmtH(r.h25)) + (b ? '<small>' + esc(L.fmtH(+b.hs25 || 0)) + '</small>' : '') + '</td><td>' + esc(L.fmtH(r.h50)) + (b ? '<small>' + esc(L.fmtH(+b.hs50 || 0)) + '</small>' : '') + '</td><td>' + esc(L.fmtEur(r.montantHS)) + '</td><td>' + esc(L.fmtEur(pc)) + (b ? '<small>' + esc(L.fmtEur(+b.prime || 0)) + '</small>' : '') + '</td><td>' + esc(L.fmtEur(nn.netPaye)) + (nreel != null ? '<small>' + esc(L.fmtEur(nreel)) + '</small>' : '') + '</td><td>' + esc(L.fmtJ(cpAll.byMonth[m] || 0)) + '</td></tr>';
    }
    const opts = '<option value="all">Depuis l\'embauche</option>' + pers.map(p => '<option value="' + p + '"' + (String(p) === String(sel) ? ' selected' : '') + '>' + esc(L.periodLabel(p)) + '</option>').join('');
    let html = '<label class="sel">Période <select data-act="globalPer">' + opts + '</select></label>';
    html += '<div class="grid2">' + stat('Heures majorées (saisies)', L.fmtH(T.h25 + T.h50), L.fmtH(T.h25) + ' à 25 % · ' + L.fmtH(T.h50) + ' à 50 %') + stat('Heures payées (bulletins)', L.fmtH(T.b25 + T.b50), L.fmtH(T.b25) + ' à 25 % · ' + L.fmtH(T.b50) + ' à 50 %') +
      stat('Prime astreinte payée', L.fmtEur(T.pp), 'calculée ' + L.fmtEur(T.pc)) + stat('Net payé (bulletins)', L.fmtEur(T.nr), 'estimé ' + L.fmtEur(T.ne)) + stat('Congés payés pris', L.fmtJ(T.cp), 'solde actuel ' + L.fmtJ(cpAll.total)) + '</div>';
    html += '<div class="muted small">Chaque ligne : chiffre calculé depuis tes saisies, avec en petit le chiffre du bulletin. Les mois sans détail saisi n\'ont que le bulletin. Touche un mois pour le détail.</div>';
    html += '<div class="tw"><table class="gt"><thead><tr><th>Mois</th><th>25 %</th><th>50 %</th><th>€ HS</th><th>Prime</th><th>Net</th><th>CP</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>Total</td><td>' + esc(L.fmtH(T.h25)) + '<small>' + esc(L.fmtH(T.b25)) + '</small></td><td>' + esc(L.fmtH(T.h50)) + '<small>' + esc(L.fmtH(T.b50)) + '</small></td><td>' + esc(L.fmtEur(T.eur)) + '</td><td>' + esc(L.fmtEur(T.pc)) + '<small>' + esc(L.fmtEur(T.pp)) + '</small></td><td>' + esc(L.fmtEur(T.ne)) + '<small>' + esc(L.fmtEur(T.nr)) + '</small></td><td>' + esc(L.fmtJ(T.cp)) + '</td></tr></tfoot></table></div>';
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
      html += '<div class="' + cls + '" title="' + esc((fer || '') + (h ? ' · ' + h : '')) + '"><span class="dn">' + (+day.slice(8)) + '</span>' + (h && h !== c.moi ? '<span class="who">' + esc(h.slice(0, 3)) + '</span>' : '') + (cg ? '<span class="cgm ' + cg + '">' + (cg === 'cp' ? 'CP' : 'CS') + '</span>' : '') + (work[day] ? '<span class="wd">' + esc(L.fmtMin(work[day])) + '</span>' : '') + (fer ? '<span class="fl">férié</span>' : '') + '</div>';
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
    const f = (k, lab, type, step, help) => '<label class="fld"><span>' + lab + '</span><input data-cfg="' + k + '" type="' + type + '"' + (step ? ' step="' + step + '"' : '') + ' value="' + esc(c[k]) + '">' + (help ? '<small>' + help + '</small>' : '') + '</label>';
    return '<section class="card"><div class="ct">Langue / Language</div><div class="seg lang"><button type="button" data-act="lang" data-k="fr" class="' + (L.LANG === 'fr' ? 'on' : '') + '">Français</button><button type="button" data-act="lang" data-k="en" class="' + (L.LANG === 'en' ? 'on' : '') + '">English</button></div></section>' +
      '<section class="card"><div class="ct">Salaire brut annuel <button class="btn sm" data-act="addSal">+ Ajouter</button></div>' +
      sal.map((s, i) => '<div class="salr"><input type="date" data-sal="' + i + '" data-f="from" value="' + esc(s.from) + '"><input type="number" step="100" data-sal="' + i + '" data-f="brut" value="' + esc(s.brut) + '"><span>€</span><button class="x" data-act="delSal" data-k="' + i + '" aria-label="Supprimer">×</button></div>').join('') +
      '<small class="muted">Chaque salaire s\'applique à partir de sa date. Taux horaire = brut ÷ 12 ÷ ' + esc(c.heuresMois) + ' h.</small></section>' +
      (c.demo ? '<section class="card sug"><div class="ct">Données de démonstration</div><p class="small">Ces données sont fictives et servent à découvrir l\'appli. Quand tu es prêt, efface-les et saisis les tiennes.</p><div class="btns"><button class="btn pri" data-act="resetAll">Effacer et commencer</button></div></section>' : '') +
      '<section class="card"><div class="ct">Identité et notes de frais</div><div class="g2">' + f('nom', 'Nom', 'text') + f('prenom', 'Prénom', 'text') + '</div>' + f('entreprise', 'Entreprise', 'text') + f('remiseA', 'Notes de frais remises à', 'text') +
      ((c.abos || [])[0] ? '<div class="g2">' + '<label class="fld"><span>Abonnement</span><input data-abo="label" value="' + esc(c.abos[0].label) + '"></label><label class="fld"><span>Montant (€)</span><input type="number" step="0.01" data-abo="montant" value="' + esc(c.abos[0].montant) + '"></label></div><div class="g2"><label class="fld"><span>Jour du mois</span><input type="number" min="1" max="28" data-abo="jour" value="' + esc(c.abos[0].jour) + '"></label><label class="chk" style="align-self:center"><input type="checkbox" data-abo="actif"' + (c.abos[0].actif ? ' checked' : '') + '> Me le rappeler chaque mois</label></div>' : '') + '</section>' +
      '<section class="card"><div class="ct">Astreinte</div>' + f('primeJour', 'Prime par jour (€ brut)', 'number', '0.5') + f('primeMult', 'Coefficient week-end et férié', 'number', '0.5') + f('moi', 'Ton nom dans le planning', 'text') + '</section>' +
      '<section class="card"><div class="ct">Heures sup</div>' + f('seuil25', 'Heures à 25 % par semaine avant 50 %', 'number', '0.5', 'De la 36e à la 43e heure : 8 h') + f('heuresMois', 'Heures mensuelles', 'number', '0.01') + f('signature', 'Signature du mail', 'text') + '</section>' +
      '<section class="card"><div class="ct">Congés</div>' + f('entree', 'Date d\'entrée', 'date') + f('cpMois', 'Jours acquis par mois', 'number', '0.01') + f('vendredi', 'Vendredi entier compte', 'number', '0.5') + f('demiVendredi', 'Demi-vendredi compte', 'number', '0.5') + f('cpDepart', 'Ajustement de solde (j)', 'number', '0.5', 'À utiliser seulement si ton solde diffère du bulletin') + '</section>' +
      '<section class="card"><div class="ct">Estimation du net</div>' + f('tauxCotis', 'Cotisations salariales (% du brut)', 'number', '0.05', 'Environ 22 % : ajuste avec tes bulletins') + f('exoHS', 'Réduction de cotisations sur les HS (%)', 'number', '0.01') + f('transport', 'Remboursement transport (€ / mois)', 'number', '0.01') + f('pasTaux', 'Taux de prélèvement à la source (%)', 'number', '0.1', 'Ton taux personnalisé, visible sur le bulletin') + '</section>' +
      '<section class="card"><div class="ct">Bulletins de paie</div>' + Object.keys(S.bulletins).sort().reverse().map(m => '<button class="row" data-act="editBul" data-k="' + m + '"><span class="rm"><b>' + esc(L.monthLabel(m)) + '</b><small>' + esc(L.fmtH(+S.bulletins[m].hs25 || 0)) + ' à 25 % · ' + esc(L.fmtH(+S.bulletins[m].hs50 || 0)) + ' à 50 % · prime ' + esc(L.fmtEur(+S.bulletins[m].prime || 0)) + '</small></span><span class="rv">' + (S.bulletins[m].netPaye !== undefined && S.bulletins[m].netPaye !== '' ? esc(L.fmtEur(+S.bulletins[m].netPaye)) : '—') + '<small>brut ' + esc(L.fmtEur(+S.bulletins[m].brut || 0)) + '</small></span></button>').join('') + '<button class="btn" data-act="editBul" data-k="">+ Ajouter un bulletin</button></section>' +
      '<section class="card"><div class="ct">Données</div><p class="small muted">Tout est stocké uniquement dans ce navigateur, sur cet appareil. Exporte régulièrement pour garder une sauvegarde.</p><div class="btns"><button class="btn" data-act="loadDemo">Charger les données de démo</button><button class="btn danger" style="width:auto" data-act="resetAll">Tout effacer</button></div></section>' +
      '<section class="card"><div class="ct">Sauvegarde</div><div class="btns"><button class="btn" data-act="exportJSON">Exporter (JSON)</button><button class="btn" data-act="exportCSV">Exporter (CSV)</button><label class="btn">Importer (JSON)<input type="file" accept=".json,application/json" data-act="import" hidden></label></div><small class="muted">L\'import remplace les lignes ayant le même identifiant et ajoute les autres.</small><textarea id="exportBox" hidden readonly></textarea></section>';
  }

  // ---------- Statistiques ----------
  function monthRetenu(m, d, prime) { // chiffres du bulletin s'il existe, sinon calculés
    const r = L.monthRecap(m, d), b = S.bulletins[m], pc = prime.prime[m] || 0;
    const h25 = b ? +b.hs25 || 0 : r.h25, h50 = b ? +b.hs50 || 0 : r.h50;
    const hsEur = Math.round((h25 * r.eur25 + h50 * r.eur50) * 100) / 100;
    const pr = b ? +b.prime || 0 : pc;
    const n = L.netMonth(d.cfg, m, hsEur, pr, autresFor(m));
    const net = b && b.netPaye !== undefined && b.netPaye !== '' ? +b.netPaye : n.netPaye;
    return { m, h25, h50, hsEur, prime: pr, net, netEst: !(b && b.netPaye !== undefined && b.netPaye !== ''), fromBul: !!b, rec: r };
  }
  function periodMonths(d) {
    const c = d.cfg, start = L.monthOf(c.entree), end = L.monthOf(L.todayISO());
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
    const opts = '<option value="all">Depuis l\'embauche</option>' + pers.map(p => '<option value="' + p + '"' + (String(p) === String(sel) ? ' selected' : '') + '>' + esc(L.periodLabel(p)) + '</option>').join('');
    let html = '<label class="sel">Période <select data-act="globalPer">' + opts + '</select></label>';
    html += '<div class="grid2 kpis">' +
      stat('Heures majorées', L.fmtH(sum('h25') + sum('h50')), L.fmtH(sum('h25')) + ' à 25 % · ' + L.fmtH(sum('h50')) + ' à 50 %') +
      stat('Gain heures sup', L.fmtEur(sum('hsEur')), 'brut, ' + (months.length ? L.fmtEur(sum('hsEur') / months.length) : '0 €') + ' / mois') +
      stat('Prime d\'astreinte', L.fmtEur(sum('prime')), astDays.length + ' j de téléphone, dont ' + astWe + ' week-end ou férié') +
      stat('Net moyen', L.fmtEur(netMoy), 'sur ' + netRows.length + ' bulletin' + (netRows.length > 1 ? 's' : ''), 'acc') +
      stat('Interventions', String(inter.length), 'temps médian ' + L.fmtMin(med) + ' · ' + L.fmtMin(effs.reduce((s, x) => s + x, 0)) + ' au total') +
      stat('Congés pris', L.fmtJ(cpPris), 'solde actuel ' + L.fmtJ(cpAll.total)) + '</div>';
    html += '<div class="muted small">Chaque mois utilise les chiffres du bulletin quand il est saisi, sinon le calcul de l\'appli.</div>';
    html += chartCard('chHeures', 'Heures majorées par mois', [['var(--c1)', 'à 25 %'], ['var(--c2)', 'à 50 %']]);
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
      { id: 'chHeures', labels: lab, full, stacked: true, fmt: L.fmtH, series: [{ name: 'à 25 %', color: '--c1', values: rows.map(r => r.h25) }, { name: 'à 50 %', color: '--c2', values: rows.map(r => r.h50) }] },
      { id: 'chNet', labels: lab, full, fmt: L.fmtEur, est: rows.map(r => r.netEst), series: [{ name: 'Net payé', color: '--c1', values: rows.map(r => r.net) }] },
      { id: 'chPrime', labels: lab, full, fmt: L.fmtEur, series: [{ name: 'Prime', color: '--c1', values: rows.map(r => r.prime) }] },
      { id: 'chHeure', labels: hours.map((_, i) => i + ' h'), full: hours.map((_, i) => i + ' h – ' + (i + 1) + ' h'), fmt: v => String(v), every: 3, series: [{ name: 'Interventions', color: '--c1', values: hours }] }
    ];
    return html;
  }
  let pendingCharts = [];
  function chartCard(id, title, legend, note) {
    return '<section class="card"><div class="ct">' + esc(title) + '</div>' + (legend ? '<div class="lgd">' + legend.map(([c, l]) => '<span><i style="background:' + c + '"></i>' + esc(l) + '</span>').join('') + '</div>' : '') + '<div class="chart" id="' + id + '"></div>' + (note ? '<div class="muted small">' + esc(note) + '</div>' : '') + '</section>';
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
    for (let k = 0; k <= nt; k++) { const v = step * k, yy = y(v); g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + yy + '" y2="' + yy + '" class="gl"/>' + '<text x="' + (ml - 6) + '" y="' + (yy + 4) + '" class="yl">' + esc(spec.fmt === L.fmtEur ? (v >= 1000 ? (v / 1000).toLocaleString(L.LOC) + ' k' : Math.round(v)) : spec.fmt(v).replace(' h', ' h')) + '</text>'; }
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
      bars += '<rect x="' + (ml + band * i) + '" y="' + mt + '" width="' + band + '" height="' + ih + '" class="hit" data-i="' + i + '"/>';
    }
    el.innerHTML = '<svg width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(spec.id) + '">' + g + '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y(0) + '" y2="' + y(0) + '" class="bl"/>' + bars + labs + '</svg><div class="tip" hidden></div>';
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
    excelP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'; s.onload = () => res(window.ExcelJS); s.onerror = () => { excelP = null; rej(new Error('load')); }; document.head.appendChild(s); });
    return excelP;
  }
  function monthData(m) {
    const { d, prime, dayMap } = derived(); const c = d.cfg;
    const rec = L.monthRecap(m, d), b = S.bulletins[m], pr = prime.prime[m] || 0;
    const net = L.netMonth(c, m, rec.montantHS, pr, autresFor(m));
    const lignes = rec.list.map(e => { const r = rec.maj[e.id] || {}; return { date: e.date, type: e.type === 'hs' ? 'Heure sup' : 'Astreinte', semaine: r.week, plages: (e.plages || []).filter(p => p[0]).map(p => p[0] + '-' + (p[1] || '?')).join(' / '), duree_h: e.duree / 60, effectif_min: e.type === 'astreinte' ? (e.effMin ?? null) : null, h25: r.h25 || 0, h50: r.h50 || 0, client: e.client || '', collegue: e.collegue || '', statut: e.statut || '', priorite: e.prio || '', description: e.desc || '' }; });
    const first = m + '-01', last = L.addDays(L.addMonths(m, 1) + '-01', -1);
    const conges = []; for (const cg of d.conges) for (const x of L.congeDays(cg, c)) if (x.date >= first && x.date <= last) conges.push({ date: x.date, type: kindLabel[cg.kind] || cg.kind, demi: cg.demi === 'matin' ? 'Matin' : cg.demi === 'aprem' ? 'Après-midi' : '', jours: cg.kind === 'cp' ? x.val : x.raw, note: cg.note || '' });
    const astreinte = []; for (let x = first; x <= last; x = L.addDays(x, 1)) if (dayMap[x] === c.moi) astreinte.push({ date: x, jour: L.JOURS[L.dow(x)], ferie: L.ferie(x) || '', coefficient: L.primeUnits(x, c), prime: L.primeUnits(x, c) * c.primeJour });
    const primes = primesOf(m).map(p => ({ libelle: p.label, montant: +p.montant || 0 }));
    return { mois: m, libelle: L.monthLabel(m), taux_horaire: rec.taux, taux_hs25: rec.eur25, taux_hs50: rec.eur50, heures_25: rec.h25, heures_50: rec.h50, montant_hs: rec.montantHS, prime_astreinte: pr, primes_exceptionnelles: primes, estimation: net, bulletin: b || null, lignes, conges, astreinte, mail: L.mailText(rec, c) };
  }
  async function exportMonth(fmt) {
    const m = ui.month, md = monthData(m), base = 'overclock-' + m;
    if (fmt === 'json') return offerFile(base + '.json', JSON.stringify(md, null, 2), 'application/json');
    if (fmt === 'csv') {
      const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"', nf = v => L.LANG === 'en' ? String(Math.round(v * 100) / 100) : String(Math.round(v * 100) / 100).replace('.', ',');
      const L2 = ['Récap ' + md.libelle, 'Heures à 25 %;' + nf(md.heures_25), 'Heures à 50 %;' + nf(md.heures_50), 'Montant HS (€);' + nf(md.montant_hs), 'Prime astreinte (€);' + nf(md.prime_astreinte), 'Brut estimé (€);' + nf(md.estimation.brut), 'Net estimé (€);' + nf(md.estimation.netPaye), ''];
      L2.push(['Date', 'Type', 'Plages', 'Durée (h)', 'dont 25 %', 'dont 50 %', 'Client', 'Collègue', 'Statut', 'Priorité', 'Description'].join(';'));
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
    kv('Heures à 25 %', md.heures_25, HRS, b0(md.bulletin, 'hs25')); kv('Heures à 50 %', md.heures_50, HRS, b0(md.bulletin, 'hs50'));
    kv('Taux horaire', md.taux_horaire, '#,##0.0000 "€"'); kv('Montant heures sup', md.montant_hs, EUR);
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
    r2.columns = [{ header: 'Date', key: 'date', width: 12 }, { header: 'Type', key: 'type', width: 12 }, { header: 'Plages', key: 'plages', width: 20 }, { header: 'Durée retenue', key: 'duree_h', width: 13 }, { header: 'dont 25 %', key: 'h25', width: 11 }, { header: 'dont 50 %', key: 'h50', width: 11 }, { header: 'Client / site', key: 'client', width: 20 }, { header: 'Collègue', key: 'collegue', width: 14 }, { header: 'Statut', key: 'statut', width: 11 }, { header: 'Description', key: 'description', width: 60 }];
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
  const trCsv = line => L.LANG === 'fr' ? line : line.split(';').map(c => /^".*"$/.test(c) ? '"' + t(c.slice(1, -1).replace(/""/g, '"')).replace(/"/g, '""') + '"' : t(c)).join(';');
  const b0 = (b, k) => b && b[k] !== undefined && b[k] !== '' ? +b[k] : null;

  const FRAIS_ACTS = new Set(['ndfAdd', 'aboAdd', 'ndfOpen', 'ndfBack', 'lgAdd', 'lgEdit', 'lgFac', 'ndfPdf', 'ndfXlsx', 'ndfRem', 'ndfUnrem', 'ndfDel', 'docF', 'docOpen', 'docAdd']);
  // ================= Notes de frais, documents, demandes de congé =================
  const CAT = { client: 'Repas clientèle – prospection', mission: 'Frais de mission (repas interne, déplacement)', autre: 'Autres frais professionnels' };
  const CAT_S = { client: 'Repas client', mission: 'Mission', autre: 'Autres frais' };
  const SLOTS = { client: [14, 15, 16, 17, 18], mission: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29], autre: [31, 32] };
  const KIND = { facture: 'Facture', ndf: 'Note de frais', conge: 'Demande de congé', autre: 'Autre' };
  const LIB = { pdf: ['https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js', 'PDFLib'], pdfw: ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', 'pdfjsWorker'], pdfjs: ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'pdfjsLib'] };
  const libP = {};
  function lib(k) {
    const [url, g] = LIB[k];
    if (window[g]) return Promise.resolve(window[g]);
    return libP[k] || (libP[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = () => window[g] ? res(window[g]) : rej(new Error('module')); s.onerror = () => { libP[k] = null; rej(new Error('Module introuvable (connexion ?)')); }; document.head.appendChild(s); }));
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
    return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept || 'application/pdf,image/*'; i.onchange = () => res(i.files[0] || null); i.click(); });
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
  async function buildNdfPdf(note, withInvoices) {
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
    y -= 6; box(330, y - 10, 225, 30, { fill: soft, border: k.acc });
    T('TOTAL À REMBOURSER', 342, y, { bold: true, size: 10 }); T(eur(noteTotal(note)) + ' €', 545, y, { bold: true, size: 13, align: 'right', color: k.acc });
    // signatures
    const yy = 70;
    box(40, yy, 250, 80); T('Signature du salarié', 50, yy + 66, { size: 8.5, color: mute });
    box(305, yy, 250, 80); T('Visa du responsable', 315, yy + 66, { size: 8.5, color: mute });
    T('Les justificatifs sont joints en annexe de ce document.', 40, 40, { size: 8, color: mute });
    if (withInvoices) {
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
    return await doc.save();
  }
  async function buildAbsencePdf(group, sigBytes) {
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
  function sigPad(onDone) {
    const f = openSheet('Signer la demande', '<div class="sigwrap"><canvas id="sigc"></canvas><span class="sigline"></span></div><div class="btns"><button type="button" class="btn sm" id="sigClr">Effacer</button><button type="button" class="btn sm" id="sigNo">Générer sans signature</button></div><small class="muted">Signe avec le doigt dans le cadre. La signature est placée dans la case « Signature du demandeur » et n\'est pas conservée.</small>',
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
        body.innerHTML = '<img class="vimg" alt="" src="' + url + '">';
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
      html += '<div class="ndl"><button class="row" data-act="lgEdit" data-k="' + l.i + '"><span class="tag t-hs">' + esc(CAT_S[l.cat] || 'Autres') + '</span><span class="rm"><b>' + esc(l.nature || '') + '</b><small>' + esc(dFr(l.date)) + ' · ' + (d ? '<span class="ok">✓ facture : ' + esc(d.title) + '</span>' : l.papier ? '<span class="ok">✓ facture papier</span>' : '<span class="warn">facture manquante</span>') + '</small></span><span class="rv">' + esc(eur(l.montant)) + ' €</span></button>' +
        (d ? '<button class="link" data-view="' + esc(d.id) + '">Voir la facture</button>' : '<button class="link" data-act="lgFac" data-k="' + l.i + '">Ajouter la facture</button>') + '</div>';
    }
    html += '</section>';
    html += '<section class="card"><div class="ct">Imprimer et remettre</div>' +
      (miss ? '<p class="warn small">' + miss + ' dépense' + (miss > 1 ? 's' : '') + ' sans facture : ajoute-la ou coche « facture papier » avant de remettre la note.</p>' : '<p class="ok small">Toutes les factures sont là.</p>') +
      '<div class="btns"><button class="btn pri" data-act="ndfPdf">PDF à imprimer</button><button class="btn" data-act="ndfXlsx">Fichier Excel</button>' + (n.pdf && S.docs[n.pdf] ? '<button class="btn" data-view="' + esc(n.pdf) + '">Copie archivée</button>' : '') + '</div>' +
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
      fld('Catégorie', '<select name="cat">' + Object.entries(CAT).map(([k, v]) => '<option value="' + k + '"' + (l.cat === k ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>') +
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
        const nid = noteId || noteForMonth(L.monthOf(fv(form, 'date')));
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
    const list = all.filter(d => (k === 'all' || d.kind === k) && (!q || (d.title + ' ' + (d.fileName || '')).toLowerCase().includes(q)));
    const chip = (kk, l) => '<button class="chip ' + (k === kk ? 'on' : '') + '" data-act="docF" data-k="' + kk + '">' + l + ' <small>' + (kk === 'all' ? all.length : all.filter(d => d.kind === kk).length) + '</small></button>';
    let html = '<div class="chips">' + chip('all', 'Tout') + chip('facture', 'Factures') + chip('ndf', 'Notes de frais') + chip('conge', 'Congés') + chip('autre', 'Autres') + '</div>';
    html += '<div class="g2" style="align-items:end"><label class="fld" style="margin:0"><span>Rechercher</span><input data-act="docQ" value="' + esc(ui.docQ || '') + '" placeholder="facture, congé…"></label><button class="btn" data-act="docAdd">+ Ajouter</button></div>';
    // congés sans demande
    const sans = arr(S.conges).filter(c => (c.kind === 'cp' || c.kind === 'special') && !(c.demande && S.docs[c.demande])).sort((a, b) => a.from < b.from ? -1 : 1);
    if (sans.length && (k === 'all' || k === 'conge')) html += '<section class="card sug"><div class="ct">Congés sans demande signée</div>' + sans.map(c => '<button class="row" data-edit="conges" data-id="' + esc(c.id) + '"><span class="tag t-cg">' + esc(kindLabel[c.kind]) + '</span><span class="rm"><b>' + esc(dFr(c.from)) + (c.to && c.to !== c.from ? ' → ' + esc(dFr(c.to)) : '') + '</b><small>Générer ou joindre la demande</small></span></button>').join('') + '</section>';
    html += '<div class="muted small">' + list.length + ' document' + (list.length > 1 ? 's' : '') + '</div>';
    for (const d of list) {
      const link = d.kind === 'facture' && d.ndf && S.ndf[d.ndf] ? 'Note de ' + moisNom(S.ndf[d.ndf].mois).toLowerCase() : d.kind === 'conge' ? ((d.congeIds || []).length + ' congé' + ((d.congeIds || []).length > 1 ? 's' : '') + ' lié' + ((d.congeIds || []).length > 1 ? 's' : '')) : '';
      html += '<button class="row" data-act="docOpen" data-k="' + esc(d.id) + '"><span class="tag ' + ({ facture: 't-hs', ndf: 't-pr', conge: 't-cg' }[d.kind] || 't-oth') + '">' + esc(KIND[d.kind] || 'Autre') + '</span><span class="rm"><b>' + esc(d.title || d.fileName) + '</b><small>' + esc(dFr(d.date)) + (d.size ? ' · ' + esc(fmtSize(d.size)) : '') + (link ? ' · ' + esc(link) : '') + '</small></span><span class="rv">' + ((d.contentType || '').includes('pdf') ? 'PDF' : 'Image') + '</span></button>';
    }
    return html;
  }
  function openDoc(id) {
    const d = S.docs[id]; if (!d) return;
    const f = openSheet(KIND[d.kind] || 'Document',
      '<div class="btns"><button type="button" class="btn pri" id="docView">Ouvrir</button><button type="button" class="btn" id="docDl">Télécharger</button></div>' +
      fld('Titre', '<input name="title" value="' + esc(d.title) + '">') +
      '<div class="g2">' + fld('Date', '<input type="date" name="date" value="' + esc(d.date) + '">') + fld('Type', '<select name="kind">' + Object.entries(KIND).map(([k, v]) => '<option value="' + k + '"' + (d.kind === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>') + '</div>' +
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
    f.querySelector('#docDl').onclick = async () => { try { const b = await fetchAsset(d.asset); await offerFile(d.fileName || (d.title + (d.contentType.includes('pdf') ? '.pdf' : '.jpg')), new Blob([b], { type: d.contentType }), d.contentType); } catch (e) { toast(e.message, true); } };
  }
  async function addDoc() {
    const file = await pickFile(); if (!file) return;
    const kind = ui.docFilter && ui.docFilter !== 'all' ? ui.docFilter : 'autre';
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
      else if (a === 'lgAdd') formLigne(id, null, { date: n.mois + (L.monthOf(L.todayISO()) === n.mois ? L.todayISO().slice(7) : '-01') });
      else if (a === 'lgEdit') formLigne(id, +k);
      else if (a === 'lgFac') {
        const file = await pickFile(); if (!file) return;
        toast('Envoi de la facture…'); const l = n.lignes[+k];
        const fac = await uploadDoc(file, { kind: 'facture', title: l.nature, date: l.date, montant: l.montant, ndf: id });
        const note = Object.assign({}, n, { lignes: n.lignes.map((x, i) => i === +k ? Object.assign({}, x, { facture: fac }) : x) });
        await write('ndf', id, note); toast('Facture ajoutée');
      }
      else if (a === 'ndfPdf') {
        toast('Préparation du PDF…');
        const bytes = await buildNdfPdf(n, true);
        openViewer({ bytes, contentType: 'application/pdf', title: 'Note de frais ' + moisNom(n.mois).toLowerCase() + ' ' + n.mois.slice(0, 4), fileName: ndfName(n, 'pdf') });
        try { // copie archivée dans Docs
          const as = await getAssets();
          if (as) {
            const old = n.pdf && S.docs[n.pdf];
            const r = await as.upload(new Blob([bytes], { type: 'application/pdf' }), { type: 'application/pdf' });
            const did = n.pdf && old ? n.pdf : newId('d');
            await write('docs', did, { kind: 'ndf', title: 'Note de frais ' + moisNom(n.mois).toLowerCase() + ' ' + n.mois.slice(0, 4), date: n.date || n.mois + '-01', asset: r.id, contentType: 'application/pdf', size: r.sizeBytes, fileName: ndfName(n, 'pdf'), createdAt: new Date().toISOString(), ndf: id });
            if (old && old.asset !== r.id) try { await as.delete(old.asset); } catch (e) { }
            if (n.pdf !== did) await write('ndf', id, Object.assign({}, S.ndf[id], { pdf: did }));
          }
        } catch (e) { }
      }
      else if (a === 'ndfXlsx') { toast('Préparation du fichier Excel…'); await saveBytes(ndfName(n, 'xlsx'), await buildNdfXlsx(n), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
      else if (a === 'ndfRem') {
        const miss = noteMissing(n);
        if (miss && !(await ask(miss + ' dépense' + (miss > 1 ? 's' : '') + ' sans facture. Marquer quand même la note comme remise ?', 'Marquer remise'))) return;
        await write('ndf', id, Object.assign({}, n, { statut: 'remise', remise: L.todayISO() })); toast('Note marquée comme remise');
      }
      else if (a === 'ndfUnrem') { const nn = Object.assign({}, n, { statut: 'brouillon' }); delete nn.remise; delete nn.id; await write('ndf', id, nn); }
      else if (a === 'ndfDel') { if (await ask('Supprimer cette note de frais ? Les factures restent dans Docs.', 'Supprimer')) { await write('ndf', id, null); ui.ndfOpen = null; render(); } }
      else if (a === 'docF') { ui.docFilter = k; render(); }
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
  function bindView() {
    const v = $('#view');
    v.onclick = ev => {
      const vw = ev.target.closest('[data-view]'); if (vw) { openViewer({ docId: vw.dataset.view }); return; }
      const t = ev.target.closest('[data-act],[data-edit]'); if (!t) return;
      if (t.dataset.edit) return openEdit(t.dataset.edit, t.dataset.id);
      const a = t.dataset.act, k = t.dataset.k;
      if (FRAIS_ACTS.has(a)) { fraisAction(a, k, t); return; }
      if (a === 'resetAll') { resetAll(); return; }
      if (a === 'lang') { if (k !== L.LANG) I18N.setLang(k); return; }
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
      if (t.dataset.abo) { const c0 = cfg(); const ab = Object.assign({}, (c0.abos || [])[0]); ab[t.dataset.abo] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value; saveCfg({ abos: [ab].concat((c0.abos || []).slice(1)) }); return; }
      if (t.dataset.act === 'listMonth') { ui.listMonth = t.value; render(); }
      else if (t.dataset.act === 'globalPer') { ui.globalPer = t.value; render(); }
      else if (t.dataset.act === 'import') importJSON(t.files[0]);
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
  // ---------- Formulaires ----------
  const sheet = () => $('#sheet');
  function openSheet(title, body, onSave, onDelete) {
    const s = sheet();
    s.innerHTML = '<form method="dialog" class="sf"><header><button type="button" class="x" data-close aria-label="Fermer">×</button><h2>' + esc(title) + '</h2><button class="btn pri" value="save">Enregistrer</button></header><div class="sb">' + body + '</div>' + (onDelete ? '<footer><button type="button" class="btn danger" data-del>Supprimer</button></footer>' : '') + '</form>';
    const form = s.querySelector('form');
    form.addEventListener('submit', async ev => { ev.preventDefault(); const r = await onSave(form); if (r !== false) closeSheet(); });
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
    return '<div class="plages">' + pl.map((p, i) => '<div class="pl"><input type="time" name="pa' + i + '" value="' + esc(p[0]) + '"><span>→</span><input type="time" name="pb' + i + '" value="' + esc(p[1]) + '"><button type="button" class="x" data-rmpl="' + i + '" aria-label="Retirer">×</button></div>').join('') + '</div><button type="button" class="link" data-addpl>+ Ajouter une plage</button>';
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
    const p = f.elements.paie; let touched = p.value && p.value !== L.monthOf(fv(f, 'date') || L.todayISO());
    p.addEventListener('input', () => touched = true);
    f.elements.date.addEventListener('change', () => { if (!touched && f.elements.date.value) p.value = L.monthOf(f.elements.date.value); });
  }

  function formHS(id, e) {
    e = e || { date: L.todayISO(), plages: [['', '']], duree: null, desc: '' };
    const f = openSheet(id ? 'Modifier l\'heure sup' : 'Nouvelle heure sup',
      fld('Date', '<input type="date" name="date" required value="' + esc(e.date) + '">') +
      '<div class="fld"><span>Plages horaires</span><div class="plwrap">' + plagesHTML(e.plages) + '</div><small id="calcd"></small></div>' +
      fld('Durée retenue', '<input name="duree" inputmode="text" placeholder="ex. 1h, 1h30, 2" value="' + esc(durStr(e.duree)) + '">', 'C\'est cette durée qui compte. Par défaut : la durée des plages.') +
      '<div class="quick"><button type="button" class="chip" data-q="exact">Durée exacte</button><button type="button" class="chip" data-q="down">Heure inférieure</button><button type="button" class="chip" data-q="up">Heure entamée</button></div>' +
      fld('Description', '<textarea name="desc" rows="3">' + esc(e.desc) + '</textarea>') +
      fld('Mois de paie', '<input type="month" name="paie" value="' + esc(e.paie || L.monthOf(e.date)) + '">', 'Change-le si la ligne doit partir sur un autre récap.'),
      async form => {
        const pl = readPlages(form); const auto = L.plagesMin(pl); const dur = parseDur(fv(form, 'duree')) ?? auto;
        if (!dur) { toast('Indique une plage ou une durée', true); return false; }
        const obj = { type: 'hs', date: fv(form, 'date'), plages: pl, duree: dur, desc: fv(form, 'desc'), paie: fv(form, 'paie') || L.monthOf(fv(form, 'date')), source: e.source || 'appli' };
        const ok = await write('entries', id || newId('h'), obj); if (ok) toast('Heure sup enregistrée'); return ok !== false;
      }, id ? () => write('entries', id, null) : null);
    let durTouched = !!id;
    f.elements.duree.addEventListener('input', () => durTouched = true);
    const upd = () => { const m = L.plagesMin(readPlages(f)); $('#calcd').textContent = m ? 'Durée des plages : ' + L.fmtMin(m) : ''; if (!durTouched && m) f.elements.duree.value = durStr(m); };
    wirePlages(f, upd); paieAuto(f); upd();
    f.querySelector('.quick').onclick = ev => { const q = ev.target.dataset.q; if (!q) return; const m = L.plagesMin(readPlages(f)); if (!m) return; durTouched = true; f.elements.duree.value = durStr(q === 'exact' ? m : q === 'down' ? Math.max(60, Math.floor(m / 60) * 60) : Math.ceil(m / 60) * 60); };
  }

  function formAst(id, e) {
    e = e || { date: L.todayISO(), plages: [['', '']], statut: 'En cours', prio: 'Moyen', effMin: null, duree: null };
    const sel = (n, opts, v) => '<select name="' + n + '">' + opts.map(o => '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + (v && !opts.includes(v) ? '<option selected>' + esc(v) + '</option>' : '') + '</select>';
    const f = openSheet(id ? 'Modifier l\'astreinte' : 'Nouvelle astreinte',
      '<div class="g2">' + fld('Statut', sel('statut', ['En cours', 'Terminé', '?'], e.statut)) + fld('Priorité', sel('prio', ['Basse', 'Moyen', 'Haute', 'Bloquant', 'Majeur', 'Planifiée'], e.prio)) + '</div>' +
      fld('Date', '<input type="date" name="date" required value="' + esc(e.date) + '">') +
      '<div class="fld"><span>Plage (début → fin)</span><div class="plwrap">' + plagesHTML(e.plages) + '</div></div>' +
      '<div class="g2">' + fld('Mon temps effectif', '<input name="eff" placeholder="ex. 35min, 1h15" value="' + esc(e.effMin != null ? durStr(e.effMin) : '') + '">') + fld('Heures comptées', '<input name="compt" type="number" min="0" step="1" value="' + esc(e.duree != null ? e.duree / 60 : '') + '">', 'Heure entamée = heure comptée') + '</div>' +
      fld('Client / site', '<input name="client" value="' + esc(e.client) + '">') +
      '<div class="g2">' + fld('Contact', '<input name="contact" value="' + esc(e.contact) + '">') + fld('Téléphone', '<input name="tel" inputmode="tel" value="' + esc(e.tel) + '">') + '</div>' +
      '<div class="g2">' + fld('Collègue', '<input name="collegue" value="' + esc(e.collegue) + '">') + fld('Ses heures', '<input name="collH" value="' + esc(e.collH) + '">') + '</div>' +
      fld('Description', '<textarea name="desc" rows="4">' + esc(e.desc) + '</textarea>') +
      fld('Mois de paie', '<input type="month" name="paie" value="' + esc(e.paie || L.monthOf(e.date)) + '">'),
      async form => {
        const effMin = parseDur(fv(form, 'eff')); const pl = readPlages(form);
        const eff = effMin ?? L.plagesMin(pl);
        let compt = fv(form, 'compt') !== '' ? +fv(form, 'compt') : Math.max(1, Math.ceil(eff / 60));
        if (!eff && !compt) { toast('Indique ton temps effectif', true); return false; }
        const obj = { type: 'astreinte', date: fv(form, 'date'), plages: pl, effMin: eff, duree: Math.round(compt * 60), statut: fv(form, 'statut'), prio: fv(form, 'prio'), client: fv(form, 'client'), contact: fv(form, 'contact'), tel: fv(form, 'tel'), collegue: fv(form, 'collegue'), collH: fv(form, 'collH'), desc: fv(form, 'desc'), paie: fv(form, 'paie') || L.monthOf(fv(form, 'date')), source: e.source || 'appli' };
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

  function openBulletin(m) {
    const b = S.bulletins[m] || { mois: m };
    const n = (k, lab, step) => fld(lab, '<input type="number" step="' + (step || '0.01') + '" name="' + k + '" value="' + esc(b[k] ?? '') + '">');
    openSheet('Bulletin de paie',
      fld('Mois', '<input type="month" name="mois" required value="' + esc(m) + '">') +
      '<div class="g2">' + n('base', 'Salaire de base') + n('brut', 'Salaire brut') + '</div>' +
      '<div class="g2">' + n('hs25', 'HS 25 % (heures)', '0.25') + n('hs50', 'HS 50 % (heures)', '0.25') + '</div>' +
      n('prime', 'Prime d\'astreinte (€)') +
      '<div class="g2">' + n('autres', 'Autres primes (€)') + fld('Libellé', '<input name="autresLabel" value="' + esc(b.autresLabel || '') + '">') + '</div>' +
      n('cpSolde', 'Solde de congés total (N-1 + N)', '0.5') +
      '<div class="g2">' + n('netAvant', 'Net avant impôt (acomptes compris)') + n('pas', 'Impôt prélevé (€)') + '</div>' +
      '<div class="g2">' + n('retenues', 'Autres retenues (€)') + n('netPaye', 'Net payé total (€)') + '</div>',
      async form => {
        const mm = fv(form, 'mois'); if (!mm) return false;
        const num = k => fv(form, k) === '' ? '' : +fv(form, k);
        const obj = { mois: mm, base: num('base'), brut: num('brut'), hs25: num('hs25') || 0, hs50: num('hs50') || 0, prime: num('prime') || 0, autres: num('autres') || 0, autresLabel: fv(form, 'autresLabel'), cpSolde: num('cpSolde'), netAvant: num('netAvant'), pas: num('pas'), retenues: num('retenues'), netPaye: num('netPaye') };
        if (mm !== m && S.bulletins[m]) await write('bulletins', m, null);
        const ok = await write('bulletins', mm, obj); if (ok) toast('Bulletin enregistré'); return ok !== false;
      }, S.bulletins[m] ? () => write('bulletins', m, null) : null);
  }

  // ---------- Export / import ----------
  async function offerFile(filename, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = url; el.download = filename; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast('Fichier téléchargé : ' + filename);
  }

  function exportJSON() {
    const out = { version: 1, exporte: new Date().toISOString(), entries: S.entries, conges: S.conges, planning: S.planning, bulletins: S.bulletins, primes: S.primes, ndf: S.ndf, docs: S.docs, config: cfg() };
    offerFile('overclock-' + L.todayISO() + '.json', JSON.stringify(out, null, 1), 'application/json');
  }
  function exportCSV() {
    const { d, maj } = derived(); const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lines = [['type', 'date', 'plages', 'duree_retenue_h', 'h25', 'h50', 'mois_paie', 'client', 'collegue', 'statut', 'priorite', 'description'].join(';')];
    for (const e of d.entries.sort((a, b) => a.date < b.date ? -1 : 1)) { const r = maj.res[e.id] || {}; lines.push([e.type, e.date, (e.plages || []).map(p => p.join('-')).join(' / '), (e.duree / 60).toString().replace('.', ','), String(r.h25 || 0).replace('.', ','), String(r.h50 || 0).replace('.', ','), e.paie, e.client, e.collegue, e.statut, e.prio, e.desc].map(q).join(';')); }
    lines.push('');
    lines.push(['conge', 'du', 'au', 'demi', 'jours_decomptes', 'note'].join(';'));
    for (const c of d.conges.sort((a, b) => a.from < b.from ? -1 : 1)) { const days = L.congeDays(c, d.cfg); lines.push([kindLabel[c.kind], c.from, c.to, c.demi, String(c.kind === 'cp' ? days.reduce((s, x) => s + x.val, 0) : days.reduce((s, x) => s + x.raw, 0)).replace('.', ','), c.note].map(q).join(';')); }
    offerFile('overclock-' + L.todayISO() + '.csv', '﻿' + lines.map(trCsv).join('\r\n'), 'text/csv');
  }
  async function importJSON(file) {
    if (!file) return;
    let o; try { o = JSON.parse(await file.text()); } catch (e) { return toast('Fichier JSON illisible', true); }
    const cols = ['entries', 'conges', 'planning', 'bulletins', 'primes', 'ndf', 'docs'];
    const n = cols.reduce((s, c) => s + Object.keys(o[c] || {}).length, 0);
    if (!(await ask('Importer ' + n + ' lignes depuis ce fichier ?', 'Importer'))) return;
    let i = 0;
    for (const c of cols) for (const [id, v] of Object.entries(o[c] || {})) { await write(c, id, v); if (++i % 20 === 0) { setStatus('Import ' + i + '/' + n, ''); await new Promise(r => setTimeout(r, 400)); } }
    if (o.config) await write('config', 'main', o.config);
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
    const D = window.makeDemo(L);
    Object.assign(S, { entries: D.entries, conges: D.conges, planning: D.planning, bulletins: {}, primes: D.primes, ndf: D.ndf, docs: D.docs, cfg: D.cfg });
    const { d, prime } = derived();
    for (let k = 3; k >= 1; k--) {
      const m = L.addMonths(L.monthOf(L.todayISO()), -k), r = L.monthRecap(m, d), pr = prime.prime[m] || 0, n = L.netMonth(d.cfg, m, r.montantHS, pr, 0);
      S.bulletins[m] = { mois: m, base: n.base, brut: n.brut, hs25: Math.round(r.h25), hs50: Math.round(r.h50), prime: pr, autres: 0, autresLabel: '', cpSolde: '', netAvant: n.netAvant, pas: n.pas, retenues: 0, netPaye: n.netPaye };
    }
    persist(); S.mode = 'local'; render();
    setStatus('Données de démonstration', 'warn');
    if (announce) toast('Données de démonstration chargées');
  }
  async function resetAll() {
    if (!(await ask('Effacer toutes les données et fichiers de cette appli sur cet appareil ? Pense à exporter avant si besoin.', 'Tout effacer'))) return;
    const m = L.monthOf(L.todayISO()) + '-01';
    Object.assign(S, { entries: {}, conges: {}, planning: {}, bulletins: {}, primes: {}, ndf: {}, docs: {}, cfg: Object.assign({}, DEFAULT_CFG, { entree: m, salaires: [{ from: m, brut: 36000 }] }) });
    try { await IDB.clear(); } catch (e) { }
    persist(); ui.view = 'settings'; saveUI(); render();
    setStatus('Enregistré sur cet appareil', 'ok'); toast('Tout est effacé : commence par tes réglages');
  }

  // ---------- Démarrage ----------
  document.querySelector('nav').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; ui.view = b.dataset.v; saveUI(); render(); $('#view').scrollTop = 0; };
  $('#fab').onclick = () => {
    openSheet('Ajouter', '<div class="pick"><button type="button" data-k="hs"><b>Heure sup</b><small>Date, plages, durée retenue</small></button><button type="button" data-k="ast"><b>Astreinte</b><small>Intervention, heure entamée comptée</small></button><button type="button" data-k="cg"><b>Congé</b><small>Journée, demi-journée, période</small></button><button type="button" data-k="pl"><b>Semaine d\'astreinte</b><small>Qui a le téléphone</small></button><button type="button" data-k="pr"><b>Prime exceptionnelle</b><small>Prime de fin d\'année, ancienneté…</small></button></div>', () => false);
    sheet().querySelector('header .pri').hidden = true;
    sheet().querySelector('.pick').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; sheet().close(); const k = b.dataset.k; if (k === 'hs') formHS(); else if (k === 'ast') formAst(); else if (k === 'cg') formConge(); else if (k === 'pr') formPrime(); else formPlan(); };
  };
  sheet().addEventListener('close', () => { if (pendingRender) render(); });

  const hadCache = loadLocal(); S.mode = 'local';
  render();
  if (!hadCache) loadDemo(false); else { S.mode = 'local'; render(); }
  setStatus(cfg().demo ? 'Données de démonstration' : 'Enregistré sur cet appareil', cfg().demo ? 'warn' : 'ok');
})();
