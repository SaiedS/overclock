// ===== Logique métier (pure, testable) =====
const L = (() => {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const D = s => new Date(s + 'T00:00:00Z');
  const addDays = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const dow = s => D(s).getUTCDay(); // 0 dimanche … 6 samedi
  const todayISO = () => { const t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); };
  const monthOf = s => s.slice(0, 7);
  const addMonths = (m, n) => { let [y, mo] = m.split('-').map(Number); mo += n; while (mo > 12) { mo -= 12; y++; } while (mo < 1) { mo += 12; y--; } return y + '-' + pad(mo); };
  // Langue d'affichage (voir src/i18n.js) : 'fr' par défaut, 'en' en option
  const LANG = (typeof window !== 'undefined' && window.I18N && window.I18N.lang) || 'fr', EN = LANG === 'en';
  const LOC = EN ? 'en-GB' : 'fr-FR';
  const MOIS = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const JOURS = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS_C = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const monthLabel = m => MOIS[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
  const dayMonth = s => s.slice(8) + '/' + s.slice(5, 7);
  const weekStart = s => addDays(s, -((dow(s) + 6) % 7));

  // Jours fériés France métropolitaine
  const ferCache = {};
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return y + '-' + pad(mo) + '-' + pad(da);
  }
  function feries(y) {
    if (ferCache[y]) return ferCache[y];
    const e = easter(y), m = {};
    const n = EN ? ["New Year's Day", 'Easter Monday', 'Labour Day', 'Victory in Europe Day', 'Ascension Day', 'Whit Monday', 'Bastille Day', 'Assumption Day', "All Saints' Day", 'Armistice Day', 'Christmas Day']
      : ["Jour de l'an", 'Lundi de Pâques', 'Fête du travail', 'Victoire 1945', 'Ascension', 'Lundi de Pentecôte', 'Fête nationale', 'Assomption', 'Toussaint', 'Armistice', 'Noël'];
    m[y + '-01-01'] = n[0]; m[addDays(e, 1)] = n[1]; m[y + '-05-01'] = n[2]; m[y + '-05-08'] = n[3];
    m[addDays(e, 39)] = n[4]; m[addDays(e, 50)] = n[5]; m[y + '-07-14'] = n[6]; m[y + '-08-15'] = n[7];
    m[y + '-11-01'] = n[8]; m[y + '-11-11'] = n[9]; m[y + '-12-25'] = n[10];
    return ferCache[y] = m;
  }
  const ferie = s => feries(+s.slice(0, 4))[s] || null;

  // Durées
  const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
  function plageMin(p) { const a = toMin(p[0]), b = toMin(p[1]); if (a == null || b == null) return 0; let d = b - a; if (d < 0) d += 1440; return d; }
  const plagesMin = ps => (ps || []).reduce((s, p) => s + plageMin(p), 0);
  const fmtH = h => { const neg = h < 0; h = Math.abs(h); let hh = Math.floor(h + 1e-9), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; } return (neg ? '−' : '') + (mm ? hh + ' h ' + pad(mm) : hh + ' h'); };
  const fmtMin = m => (m > 0 && m < 60) ? Math.round(m) + ' min' : fmtH(m / 60);
  const fmtPlage = p => p[0] ? (p[0].replace(':', ' h ').replace(' h 00', ' h') + ' – ' + (p[1] ? p[1].replace(':', ' h ').replace(' h 00', ' h') : '?')) : '';
  const fmtEur = v => { const r = Math.round(v * 100) / 100, o = { minimumFractionDigits: 2, maximumFractionDigits: 2 }; return EN ? (r < 0 ? '-€' : '€') + Math.abs(r).toLocaleString(LOC, o) : r.toLocaleString(LOC, o) + ' €'; };
  const fmtJ = v => (Math.round(v * 100) / 100).toLocaleString(LOC) + (EN ? ' d' : ' j');

  // Salaire
  function salaireAt(cfg, s) {
    const list = [...(cfg.salaires || [])].sort((a, b) => a.from < b.from ? -1 : 1);
    let cur = list[0] ? list[0].brut : 0;
    for (const x of list) if (x.from <= s) cur = x.brut;
    return cur;
  }
  const taux = (cfg, s) => Math.round(salaireAt(cfg, s) / 12 / (cfg.heuresMois || 151.67) * 10000) / 10000;

  // Majorations : par semaine civile (lun → dim), dans l'ordre chronologique, 8 premières h à 25 %, ensuite 50 %
  function startKey(e) { const p = (e.plages || [])[0]; return e.date + 'T' + (p && p[0] ? p[0] : '99:99'); }

  // ---------- Conventions collectives ----------
  // Règles par défaut de chaque convention. Les réglages de l'utilisateur (tauxHS1, tauxHS2, seuil25, contingent)
  // les remplacent quand ils sont renseignés (accord d'entreprise, usage…). Sources : Code du travail (L3121-33, L3121-36),
  // CCN Syntec IDCC 1486 (art. 6.2 contingent, congés d'ancienneté), CCN Métallurgie IDCC 3248 (art. 99, congés d'ancienneté).
  const CONVENTIONS = {
    syntec: { nom: 'Syntec (IDCC 1486)', taux1: 25, taux2: 50, seuil: 8, contingent: { etam: 130, cadre: 220 }, anciennete: [[5, 1], [10, 2], [15, 3], [20, 4]], primeVacances: true, dim: 100, dimHab: 25, dimSeuil: 15 },
    legal: { nom: 'Code du travail (sans convention)', taux1: 25, taux2: 50, seuil: 8, contingent: 220, anciennete: [] },
    metallurgie: { nom: 'Métallurgie (IDCC 3248)', taux1: 25, taux2: 50, seuil: 8, contingent: 220, anciennete: [[2, 1], [2, 2, 45], [20, 3, 56]] },
    autre: { nom: 'Autre convention ou accord d\'entreprise', taux1: 25, taux2: 50, seuil: 8, contingent: 220, anciennete: [] }
  };
  function rules(cfg) {
    const key = CONVENTIONS[cfg.convention] ? cfg.convention : 'syntec', c = CONVENTIONS[key];
    const num = (v, d) => v === '' || v == null || isNaN(+v) ? d : +v;
    const cont = typeof c.contingent === 'object' ? c.contingent[cfg.statut === 'etam' ? 'etam' : 'cadre'] : c.contingent;
    return { key, nom: c.nom, taux1: Math.max(10, num(cfg.tauxHS1, c.taux1)), taux2: Math.max(10, num(cfg.tauxHS2, c.taux2)), seuil: Math.max(0, num(cfg.seuil25, c.seuil)), contingent: Math.max(0, num(cfg.contingent, cont)), anciennete: c.anciennete, primeVacances: !!c.primeVacances, dim: Math.max(0, num(cfg.dimTaux, c.dim || 0)), dimHab: c.dimHab == null ? 1e3 : c.dimHab, dimSeuil: c.dimSeuil || 366 };
  }
  // Jours de congés d'ancienneté acquis à une date (ancienneté et, si la convention le prévoit, âge)
  function ancienneteDays(cfg, iso) {
    if (!cfg.entree) return 0;
    const yrs = (a, b) => { let y = +b.slice(0, 4) - +a.slice(0, 4); if (b.slice(5) < a.slice(5)) y--; return y; };
    const anc = yrs(cfg.entree, iso), age = cfg.naissance ? yrs(cfg.naissance, iso) : null;
    let d = 0; for (const [a, j, minAge] of rules(cfg).anciennete) if (anc >= a && (!minAge || (age != null && age >= minAge))) d = Math.max(d, j);
    return d;
  }
  // Heures sup (et interventions comptées en heures sup) sur une année civile, pour le contingent
  function hsYear(entries, year) { return entries.filter(e => !e.exclu && (e.type === 'hs' || e.type === 'astreinte') && String(e.date).slice(0, 4) === String(year)).reduce((s, e) => s + (+e.duree || 0), 0) / 60; }

  // ---------- Dimanches et jours fériés ----------
  // Minutes retenues tombant un dimanche ou un jour férié, par date. Une plage qui passe minuit est coupée à minuit ;
  // un férié qui tombe un dimanche ne compte qu'une fois.
  const estSpecial = s => dow(s) === 0 || !!ferie(s);
  function joursSpeciaux(e) {
    const per = {}; let tot = 0, off = 0, prev = -1;
    for (const p of e.plages || []) {
      let a = p && p[0] ? toMin(p[0]) : null, b = p && p[1] ? toMin(p[1]) : null; if (a == null || b == null) continue;
      a += off; if (a < prev) { a += 1440; off += 1440; }
      b += off; if (b < a) { b += 1440; off += 1440; } prev = b;
      for (let x = a; x < b;) { const j = Math.floor(x / 1440), y = Math.min(b, (j + 1) * 1440); per[j] = (per[j] || 0) + y - x; tot += y - x; x = y; }
    }
    if (!tot) { per[0] = 1; tot = 1; }
    return Object.keys(per).map(j => ({ date: addDays(e.date, +j), min: (+e.duree || 0) * per[j] / tot })).filter(x => x.min > 0 && estSpecial(x.date)).map(x => Object.assign(x, { nom: ferie(x.date) ? (EN ? 'public holiday' : 'jour férié') : (EN ? 'Sunday' : 'dimanche') }));
  }
  const dimRules = cfg => { const R = rules(cfg); return { dim: R.dim, hab: Math.min(R.dim, R.dimHab), seuil: R.dimSeuil, art: R.key === 'syntec' }; };
  function majorations(entries, cfg) {
    const DR = dimRules(cfg), vus = {};
    const seuil = rules(cfg).seuil;
    const list = entries.filter(e => !e.exclu).slice().sort((a, b) => startKey(a) < startKey(b) ? -1 : startKey(a) > startKey(b) ? 1 : (a.id < b.id ? -1 : 1));
    const cum = {}, res = {};
    for (const e of list) {
      const w = weekStart(e.date), h = (e.duree || 0) / 60, c = cum[w] || 0;
      const h25 = Math.max(0, Math.min(h, seuil - c)), h50 = h - h25;
      // Majoration en plus de celle des heures sup : taux « exceptionnel » jusqu'au seuil de jours dans l'année civile, « habituel » ensuite
      let d1 = 0, d2 = 0; const jours = joursSpeciaux(e);
      for (const x of jours) { const y = x.date.slice(0, 4), v = vus[y] = vus[y] || {}; if (!v[x.date]) v[x.date] = Object.keys(v).length + 1; if (v[x.date] <= DR.seuil) d1 += x.min / 60; else d2 += x.min / 60; }
      cum[w] = c + h; res[e.id] = { h25, h50, week: w, d1, d2, jours };
    }
    return { res, weekTotals: cum };
  }

  // Planning d'astreinte : pour chaque jour, le titulaire est la ligne qui le couvre avec la date de début la plus récente
  function planningDays(planning) {
    const rows = planning.slice().sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : (a.id < b.id ? -1 : 1));
    const map = {};
    for (const r of rows) { if (!r.from || !r.to) continue; for (let d = r.from; d <= r.to; d = addDays(d, 1)) map[d] = r.holder; }
    return map;
  }
  const primeUnits = (s, cfg) => (dow(s) === 0 || dow(s) === 6 || ferie(s)) ? (cfg.primeMult ?? 2) : 1;
  // ---------- Arrêt des comptes ----------
  // cfg.clotures = { 'AAAA-MM': { date: dernier jour compté, prime: true si la prime d'astreinte est décalée aussi } }
  // Ce qui est daté après l'arrêt part sur la paie du mois suivant. Rien n'est réécrit dans les saisies : rouvrir le mois remet tout en place.
  function cloture(cfg, m) { const c = cfg && cfg.clotures && Object.prototype.hasOwnProperty.call(cfg.clotures, m) ? cfg.clotures[m] : null; return c && typeof c.date === 'string' && monthOf(c.date) === m ? c : null; }
  function payMonth(s, cfg, prime) { const m = monthOf(s), c = cloture(cfg, m); return c && s > c.date && !(prime && !c.prime) ? addMonths(m, 1) : m; }
  // Mois de paie d'une ligne : celui choisi à la main s'il y en a un, sinon celui de sa date en tenant compte des arrêts
  function payOf(e, cfg) { return e.paieFixe || (e.paie && e.paie !== monthOf(e.date)) ? e.paie : payMonth(e.date, cfg); }
  // Ce qu'il faut enregistrer pour que payOf redonne le mois choisi dans le formulaire
  function paieField(date, choix, cfg) { const m = monthOf(date), auto = payMonth(date, cfg); return !choix || choix === auto ? { paie: m } : choix === m ? { paie: m, paieFixe: true } : { paie: choix }; }
  function payPeriod(m, cfg) { const c = cloture(cfg, m), p = cloture(cfg, addMonths(m, -1)); return { from: p ? addDays(p.date, 1) : null, to: c ? c.date : null }; }
  function primeByMonth(dayMap, cfg) {
    const out = {}, days = {};
    for (const [s, who] of Object.entries(dayMap)) {
      if (who !== cfg.moi) continue;
      const m = payMonth(s, cfg, true); out[m] = (out[m] || 0) + primeUnits(s, cfg) * (cfg.primeJour ?? 10); days[m] = (days[m] || 0) + 1;
    }
    return { prime: out, days };
  }

  // Congés
  function dayValue(s, demi, cfg) {
    const w = dow(s);
    if (w === 0 || w === 6 || ferie(s)) return 0;
    if (w === 5) return demi ? (cfg.demiVendredi ?? 1) : (cfg.vendredi ?? 2);
    return demi ? 0.5 : 1;
  }
  function congeDays(c, cfg) { // [{date, val}]
    const out = [];
    if (!c.from) return out;
    const to = c.to && c.to >= c.from ? c.to : c.from;
    const demi = c.demi && c.from === to;
    for (let d = c.from; d <= to; d = addDays(d, 1)) out.push({ date: d, val: dayValue(d, demi, cfg), raw: (dow(d) === 0 || dow(d) === 6 || ferie(d)) ? 0 : (demi ? 0.5 : 1) });
    return out;
  }
  const periodOf = m => { const y = +m.slice(0, 4), mo = +m.slice(5); return mo >= 6 ? y : y - 1; }; // période juin(y) → mai(y+1)
  const periodLabel = y => MOIS[5] + ' ' + y + ' → ' + MOIS[4] + ' ' + (y + 1);
  function cpLedger(conges, cfg, asOfMonth, includeFuture) {
    const per = {};
    const P = y => per[y] || (per[y] = { acq: 0, pris: 0 });
    const start = monthOf(cfg.entree || '2024-01-01');
    for (let m = start; m <= asOfMonth; m = addMonths(m, 1)) P(periodOf(m)).acq += (cfg.cpMois ?? 2.5);
    if (cfg.cpDepart) P(periodOf(start)).acq += +cfg.cpDepart;
    // congés d'ancienneté : crédités au début de chaque période (1er juin) selon l'ancienneté à cette date
    for (let y = periodOf(start); y <= periodOf(asOfMonth); y++) { const d = ancienneteDays(cfg, y + '-06-01'); if (d) { P(y).acq += d; P(y).anc = d; } }
    const days = [];
    const byMonth = {}, specialByMonth = {};
    let avenir = 0;
    for (const c of conges) for (const x of congeDays(c, cfg)) {
      const m = monthOf(x.date);
      if (m > asOfMonth && !includeFuture) continue;
      if (c.kind === 'cp' && x.date > todayISO()) avenir += x.val;
      if (c.kind === 'cp') { days.push(x); byMonth[m] = (byMonth[m] || 0) + x.val; }
      else specialByMonth[m] = (specialByMonth[m] || 0) + x.raw;
    }
    days.sort((a, b) => a.date < b.date ? -1 : 1);
    const keys = () => Object.keys(per).map(Number).sort((a, b) => a - b);
    for (const x of days) {
      let rest = x.val;
      for (const k of keys()) { const p = per[k]; const free = p.acq - p.pris; if (free <= 0) continue; const t = Math.min(free, rest); p.pris += t; rest -= t; if (rest <= 1e-9) break; }
      if (rest > 1e-9) { const k = Math.max(periodOf(monthOf(x.date)), ...keys()); P(k).pris += rest; }
    }
    for (const k in per) per[k].solde = per[k].acq - per[k].pris;
    const total = Object.values(per).reduce((s, p) => s + p.solde, 0);
    return { per, total, byMonth, specialByMonth, avenir };
  }

  // Récap d'un mois de paie
  function monthRecap(m, data) {
    const { entries, cfg } = data;
    const maj = majorations(entries, cfg).res;
    const list = entries.filter(e => e.paie === m && !e.exclu).sort((a, b) => startKey(a) < startKey(b) ? -1 : 1);
    const weeks = {};
    let h25 = 0, h50 = 0, hHS = 0, hAst = 0, d1 = 0, d2 = 0;
    for (const e of list) {
      const r = maj[e.id] || { h25: 0, h50: 0, d1: 0, d2: 0, week: weekStart(e.date) };
      (weeks[r.week] = weeks[r.week] || { week: r.week, items: [], h25: 0, h50: 0, d1: 0, d2: 0 }).items.push(e);
      weeks[r.week].d1 += r.d1; weeks[r.week].d2 += r.d2; d1 += r.d1; d2 += r.d2;
      weeks[r.week].h25 += r.h25; weeks[r.week].h50 += r.h50; h25 += r.h25; h50 += r.h50;
      if (e.type === 'hs') hHS += e.duree / 60; else hAst += e.duree / 60;
    }
    const t = taux(cfg, m + '-01');
    const R = rules(data.cfg), eur25 = Math.round(t * (1 + R.taux1 / 100) * 10000) / 10000, eur50 = Math.round(t * (1 + R.taux2 / 100) * 10000) / 10000;
    const montantHS = Math.round((h25 * eur25 + h50 * eur50) * 100) / 100, DR = dimRules(cfg), montantDim = Math.round(t * (d1 * DR.dim + d2 * DR.hab)) / 100;
    return { m, list, weeks: Object.values(weeks).sort((a, b) => a.week < b.week ? -1 : 1), h25, h50, hHS, hAst, taux: t, eur25, eur50, montantHS, d1, d2, hDim: d1 + d2, montantDim, maj };
  }

  // Estimation du net à partir du brut (modèle calé sur les bulletins)
  function netMonth(cfg, m, montantHS, prime, autres) {
    const base = Math.round(salaireAt(cfg, m + '-01') / 12 * 100) / 100;
    const brut = base + (montantHS || 0) + (prime || 0) + (autres || 0);
    const tc = (cfg.tauxCotis ?? 22) / 100, exo = (cfg.exoHS ?? 11.31) / 100;
    const cotis = tc * brut - exo * (montantHS || 0);
    const transport = +(cfg.transport ?? 0) || 0;
    const mutuelle = +(cfg.mutuelle ?? 0) || 0; // part salariale de la complémentaire santé (€ / mois)
    const netAvant = brut - cotis + transport - mutuelle;
    const netImp = brut - cotis - (1 - exo) * (montantHS || 0) + 0.0285 * brut;
    const pas = Math.max(0, netImp) * (cfg.pasTaux ?? 0) / 100;
    const r2 = v => Math.round(v * 100) / 100;
    return { base, brut: r2(brut), cotis: r2(cotis), transport, mutuelle, netAvant: r2(netAvant), netImp: r2(netImp), pas: r2(pas), netPaye: r2(netAvant - pas) };
  }

  function mailText(rec, cfg) {
    const L2 = [], T = EN ? {
      hi: 'Hello,', intro: 'Here is the summary of my overtime for ', week: 'Week of ', ast: '- On-call: ', over: ' over the week: ', and: ' and ', h: (x, p) => fmtH(x) + ' at ' + p + '%',
      tot: m => 'Total ' + m + ' (on-call included)', th: (x, p) => '- ' + fmtH(x) + ' at ' + p + '%', bye: 'Thanks,', wk: w => MOIS[+w.slice(5, 7) - 1] + ' ' + (+w.slice(8))
    } : {
      hi: 'Bonjour,', intro: 'Voici le récapitulatif de mes heures supplémentaires pour ', week: 'Semaine du ', ast: '- Astreinte : ', over: ' sur la semaine : ', and: ' et ', h: (x, p) => fmtH(x) + ' majorée' + (x > 1 ? 's' : '') + ' à ' + p + ' %',
      tot: m => 'Total ' + m + ' (astreintes comprises)', th: (x, p) => '- ' + fmtH(x) + ' majorées à ' + p + ' %', bye: 'Merci,', wk: w => (+w.slice(8)) + ' ' + MOIS[+w.slice(5, 7) - 1]
    };
    const P = payPeriod(rec.m, cfg), j = s => EN ? MOIS[+s.slice(5, 7) - 1] + ' ' + (+s.slice(8)) : (+s.slice(8) === 1 ? '1er' : +s.slice(8)) + ' ' + MOIS[+s.slice(5, 7) - 1];
    const per = P.from && P.to ? (EN ? ' (from ' + j(P.from) + ' to ' + j(P.to) + ')' : ' (du ' + j(P.from) + ' au ' + j(P.to) + ')') : P.to ? (EN ? ' (accounts closed on ' + j(P.to) + ')' : ' (comptes arrêtés au ' + j(P.to) + ')') : P.from ? (EN ? ' (from ' + j(P.from) + ')' : ' (à partir du ' + j(P.from) + ')') : '';
    L2.push(T.hi, '', T.intro + monthLabel(rec.m) + per + (EN ? ':' : ' :'), '');
    // Dimanches et fériés : signalés ligne par ligne, puis dans le total de la semaine et du mois
    const DR = dimRules(cfg), pct = p => EN ? '+' + p + '%' : 'de ' + p + ' %', spec = x => (EN ? x.nom + ' ' + dayMonth(x.date) : x.nom + ' ' + dayMonth(x.date));
    const tx = r => [r.d1 && DR.dim ? pct(DR.dim) : '', r.d2 && DR.hab ? pct(DR.hab) : ''].filter(Boolean).join(EN ? ' and ' : ' et ');
    const dont = (r, fin) => [[r.d1, DR.dim], [r.d2, DR.hab]].filter(x => x[0] > 0 && x[1]).map(x => fin ? (EN ? '- of which ' + fmtH(x[0]) + ' on a Sunday or public holiday: extra ' + pct(x[1]) + ' on top of the overtime rate' : '- dont ' + fmtH(x[0]) + ' un dimanche ou un jour férié : majoration supplémentaire de ' + x[1] + ' %, en plus de celle des heures sup') + (DR.art ? (EN ? ' (Syntec, article 6.3)' : ' (Syntec, article 6.3)') : '') : (EN ? ', of which ' + fmtH(x[0]) + ' with an extra ' + pct(x[1]) : ', dont ' + fmtH(x[0]) + ' majorée' + (x[0] > 1 ? 's ' : ' ') + pct(x[1]) + ' en plus (dimanche ou jour férié)'));
    for (const w of rec.weeks) {
      L2.push(T.week + T.wk(w.week));
      let ast = 0; const astDim = [];
      for (const e of w.items) {
        const pl = (e.plages || []).filter(p => p[0]).map(fmtPlage).join(' / '), r0 = rec.maj[e.id];
        if (e.type === 'hs') L2.push('- ' + dayMonth(e.date) + (pl ? ', ' + pl : '') + ' (' + fmtMin(e.duree) + ')' + (EN ? ': ' : ' : ') + (e.desc || '') + (r0 && tx(r0) ? (EN ? ' → ' : ' → ') + r0.jours.map(x => spec(x) + (Math.abs(x.min - e.duree) > .5 ? ' (' + fmtMin(x.min) + ')' : '')).join(', ') + (EN ? ': extra ' : ' : majoration supplémentaire ') + tx(r0) : ''));
        else { ast += e.duree; if (r0 && tx(r0)) r0.jours.forEach(x => astDim.push([x, tx(r0)])); }
      }
      if (ast) L2.push(T.ast + fmtMin(ast));
      { const g = {}; astDim.forEach(([x, p]) => { const k = spec(x) + '|' + p; g[k] = (g[k] || 0) + x.min; }); Object.keys(g).forEach(k => { const [n, p] = k.split('|'); L2.push((EN ? '  of which ' : '  dont ') + n + (EN ? ': ' : ' : ') + fmtMin(g[k]) + (EN ? ', extra ' : ', majoration supplémentaire ') + p); }); }
      const tot = w.h25 + w.h50;
      const parts = [];
      if (w.h25) parts.push(T.h(w.h25, rules(cfg).taux1));
      if (w.h50) parts.push(T.h(w.h50, rules(cfg).taux2));
      L2.push('→ ' + fmtH(tot) + T.over + parts.join(T.and) + dont(w).join(''), '');
    }
    L2.push(T.tot(MOIS[+rec.m.slice(5) - 1]));
    L2.push(T.th(rec.h25, rules(cfg).taux1));
    if (rec.h50) L2.push(T.th(rec.h50, rules(cfg).taux2));
    dont(rec, true).forEach(x => L2.push(x));
    L2.push('', T.bye, cfg.signature || '');
    return L2.join('\n');
  }

  return { LANG, LOC, CONVENTIONS, rules, ancienneteDays, hsYear, netMonth, MOIS_C, pad, iso, D, addDays, dow, todayISO, monthOf, addMonths, MOIS, JOURS, monthLabel, dayMonth, weekStart, feries, ferie, toMin, plageMin, plagesMin, fmtH, fmtMin, fmtPlage, fmtEur, fmtJ, salaireAt, taux, majorations, planningDays, primeByMonth, primeUnits, dayValue, congeDays, periodOf, periodLabel, cpLedger, joursSpeciaux, dimRules, monthRecap, mailText, cloture, payMonth, payOf, paieField, payPeriod };
})();
if (typeof module !== 'undefined') module.exports = L;
