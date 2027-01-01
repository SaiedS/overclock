// ===== Affichage « Cadran » =====
// Ce module ne fait que présenter : il ne calcule rien de nouveau et n'écrit aucune donnée lui-même.
// Il reçoit de app.js les données, les calculs, les formulaires et les vues classiques (ctx), et reprend
// leurs blocs quand ils existent : les deux affichages montrent donc toujours les mêmes chiffres.
// Le choix de l'affichage est gardé sur l'appareil, à part des données (clé « overclock-affichage »).
window.CADRAN = ctx => {
  const { L, S, ui, esc, arr, cfg } = ctx;
  // Anglais (le français est la langue source)
  if (window.I18N && window.I18N.add) window.I18N.add({
    "Jour": "Day",
    "Mois": "Month",
    "Paie": "Pay",
    "Papiers": "Papers",
    "Heures": "Hours",
    "Ce mois": "This month",
    "Historique": "History",
    "Documents": "Documents",
    "Contrat": "Contract",
    "Rappels": "Reminders",
    "Données": "Data",
    "Appli": "App",
    "Ajouter": "Add",
    "En congé": "On leave",
    "Pas encore pointé": "Not clocked in yet",
    "Jour de repos": "Day off",
    "journée de": "planned day:",
    "rien à pointer": "nothing to clock",
    "Journée terminée": "Day finished",
    "fini à": "finished at",
    "Au travail depuis": "Working since",
    "En pause": "On break",
    "départ à": "leave at",
    "de dépassement": "over your day",
    "journée faite": "day complete",
    "férié": "holiday",
    "congé": "leave",
    "non pointé": "not clocked",
    "prévu": "planned",
    "Semaine en cours": "This week",
    "Toutes mes heures": "All my hours",
    "Dépassements à classer": "Extra time to sort",
    "sur": "of",
    "Au solde": "To balance",
    "Heure sup : payée. Au solde : rattrape les jours plus courts. Ignorer : pas compté.": "Overtime: paid. To balance: makes up for shorter days. Ignore: not counted.",
    "À faire": "To do",
    "Tout est à jour.": "All up to date.",
    "Masquer": "Hide",
    "Congés à venir sans demande signée :": "Upcoming leave without a signed request:",
    "Voir les congés": "See leave",
    "Nouvel affichage": "New look",
    "Tes données n'ont pas changé. Tu peux revenir à l'ancien affichage à tout moment : bouton rond en haut à droite, puis Appli.": "Your data has not changed. You can go back to the old look any time: round button at the top right, then App.",
    "J'ai compris": "Got it",
    "Revenir à l'ancien": "Back to the old look",
    "Pointages du jour": "Today's clockings",
    "J'ai oublié de pointer": "I forgot to clock",
    "Solde d'heures": "Hours balance",
    "à rattraper": "to make up",
    "d'avance": "ahead",
    "à l'équilibre": "balanced",
    "Net du mois": "Net this month",
    "bulletin": "payslip",
    "estimé après impôt": "estimated, after tax",
    "Voir la paie": "See pay",
    "Heures saisies": "Logged hours",
    "Férié :": "Holiday:",
    "Détail": "Details",
    "Pointer ce jour": "Clock this day",
    "+ Intervention": "+ Call-out",
    "+ Congé": "+ Leave",
    "Travaillé": "Worked",
    "Dépassement ou saisie": "Extra or logged time",
    "Ton astreinte": "Your on-call",
    "Travaillé ce mois": "Worked this month",
    "Attendu": "Expected",
    "Écart": "Difference",
    "Congés payés disponibles": "Paid leave available",
    "après": "after",
    "posés à venir": "already booked",
    "rien de posé à venir": "nothing booked",
    "Disponible": "Available",
    "Déjà posé": "Booked",
    "Poser un congé": "Book leave",
    "À venir": "Upcoming",
    "Pris": "Taken",
    "Aucun congé posé.": "No leave booked.",
    "Tout afficher": "Show all",
    "Salaire de base": "Base salary",
    "Autres primes": "Other bonuses",
    "Cotisations salariales": "Employee contributions",
    "Remboursement transport": "Transport refund",
    "Mutuelle (part salariale)": "Health cover (employee share)",
    "Impôt à la source": "Income tax withheld",
    "brut": "gross",
    "après impôt": "after tax",
    "bulletin · estimé ": "payslip · estimated ",
    "Modifier le bulletin": "Edit the payslip",
    "Importer le bulletin": "Import the payslip",
    "Du brut au net": "From gross to net",
    "Contingent annuel": "Yearly overtime quota",
    "Heures sup utilisées en": "Overtime used in",
    "Affichage": "Display",
    "Cadran (nouveau)": "Dial (new)",
    "Classique (ancien)": "Classic (old)",
    "Barre de menu sur téléphone": "Menu bar on phones",
    "En bas": "Bottom",
    "En haut": "Top",
    "Change seulement la présentation, sur cet appareil. Tes données restent les mêmes dans les deux affichages.": "Changes only the look, on this device. Your data stays the same in both.",
    "Ancien affichage : Réglages pour revenir au nouveau": "Old look: open Settings to get the new one back",
    "Nouvel affichage activé": "New look on",
    "Glisser le doigt pour passer à la page suivante": "Swipe to go to the next page",
    "Vers la droite": "To the right",
    "Vers la gauche": "To the left",
    "Désactivé": "Off",
    "Travail": "Work",
    "Dépassement": "Extra time",
    "Travail prévu": "Planned work",
    "Que s'est-il passé ?": "What happened?",
    "Raconte en une phrase": "Say it in one sentence",
    "2h sup hier, mise en prod": "2h overtime yesterday, release",
    "Continuer": "Continue",
    "J'ai fini plus tard": "I finished late",
    "On m'a appelé": "I got called",
    "Intervention d'astreinte": "On-call intervention",
    "Je m'absente": "I'm taking time off",
    "Congé, absence": "Leave, absence",
    "J'ai payé quelque chose": "I paid for something",
    "Note de frais": "Expense report",
    "J'ai reçu un bulletin": "I got a payslip",
    "PDF lu tout seul": "PDF read automatically",
    "J'ai un papier à ranger": "I have a paper to file",
    "Facture, courrier": "Receipt, letter",
    "Corriger la journée": "Fix the day",
    "J'ai une prime": "I got a bonus",
    "Tour d'astreinte": "On-call turn",
    "Coller un tableau": "Paste a table",
    "Interventions depuis un tableur": "Call-outs from a spreadsheet",
    "Je n'ai pas compris : choisis un geste ci-dessous": "I didn't get that: pick an option below",
    "Dépense": "Expense",
    "Bulletin de paie": "Payslip",
    "aujourd'hui": "today",
    "demi-journée": "half day",
    "Gain estimé :": "Estimated gain:",
  });
  const T = s => (window.t ? window.t(s) : s);
  const E = s => esc(T(s));
  const KEY = 'overclock-affichage', BAR = 'overclock-barre', SEEN = 'overclock-affichage-vu', SW = 'overclock-glisser-2';
  // Une appli hôte peut fournir pref/savePref si la mémoire locale n'y est pas durable ; gardé séparément pour téléphone et ordinateur
  const dev = k => (window.matchMedia('(pointer:coarse)').matches ? 'tel:' : 'ordi:') + k;
  const get = (k, d) => { let v = null; try { v = localStorage.getItem(k); } catch (e) { } return v || (ctx.pref && ctx.pref(dev(k))) || d; };
  const put = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { } if (ctx.savePref) ctx.savePref(dev(k), v); };
  const mem = {};
  const on = () => (mem[KEY] || get(KEY, 'cadran')) !== 'classique';
  const bar = () => mem[BAR] || get(BAR, ctx.barre || 'bas');
  const wide = window.matchMedia('(min-width:1100px)');
  const $ = s => document.querySelector(s);
  const hh = s => String(s || '').replace(':', L.LANG === 'en' ? ':' : 'h');
  const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return L.pad(Math.floor(m / 60)) + ':' + L.pad(m % 60); };
  const nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const longDay = iso => cap(L.JOURS[L.dow(iso)]) + ' ' + (+iso.slice(8)) + ' ' + L.MOIS[+iso.slice(5, 7) - 1];
  const rl = n => ctx.rl ? ctx.rl(n) : n === 1 ? 'à 25 %' : 'à 50 %';

  // ---------- Reprise des blocs des vues classiques ----------
  // Découpe le HTML d'une vue en blocs, retrouvés ensuite par leur titre (en français, avant traduction)
  function blocks(html) {
    const tp = document.createElement('template'); tp.innerHTML = html;
    return [...tp.content.children].map(el => { const c = el.querySelector && el.querySelector(':scope > .ct'); return { el, title: c ? c.textContent.trim() : '', html: el.outerHTML }; });
  }
  const pick = (bl, start) => bl.filter(b => b.title.startsWith(start)).map(b => b.html).join('');

  // ---------- Petits éléments ----------
  const card = (title, side, body, cls) => '<section class="card ' + (cls || '') + '">' + (title ? '<div class="ct"><span>' + E(title) + '</span>' + (side || '') + '</div>' : '') + body + '</section>';
  const btn = (label, act, k, cls) => '<button type="button" class="btn ' + (cls || '') + '" data-act="' + esc(act) + '"' + (k != null ? ' data-k="' + esc(k) + '"' : '') + '>' + E(label) + '</button>';
  const lnk = (label, act, k) => '<button type="button" class="lnk" data-act="' + esc(act) + '"' + (k != null ? ' data-k="' + esc(k) + '"' : '') + '>' + E(label) + '</button>';
  const tile = (label, value, sub, act, k, cls) => '<button type="button" class="ktile ' + (cls || '') + '" data-act="' + esc(act) + '" data-k="' + esc(k) + '"><small>' + E(label) + '</small><b>' + esc(value) + '</b><span>' + esc(sub || '') + '</span></button>';
  const seg = items => '<div class="seg kseg">' + items.map(([k, l]) => '<button type="button" data-act="kgo" data-k="' + k + '" class="' + (cur() === k ? 'on' : '') + '">' + E(l) + '</button>').join('') + '</div>';
  const mnav = (id, m) => '<div class="mnav"><button type="button" data-act="mprev" data-k="' + id + '" aria-label="' + E('Mois précédent') + '">‹</button><span>' + esc(L.monthLabel(m)) + '</span><button type="button" data-act="mnext" data-k="' + id + '" aria-label="' + E('Mois suivant') + '">›</button></div>';

  // ---------- Où est-on ? Les deux affichages partagent ui.view et ui.recapTab ----------
  const SEG = {
    tmois: [['cal', 'Calendrier'], ['temps', 'Heures'], ['list', 'Saisies'], ['cg', 'Congés']],
    tpaie: [['mois', 'Ce mois'], ['stats', 'Stats'], ['global', 'Historique']],
    tpap: [['frais', 'Notes de frais'], ['docs', 'Documents']]
  };
  const cur = () => ui.view === 'recap' ? ui.recapTab || 'mois' : ui.view;
  const tabOf = k => k === 'home' ? 'home' : k === 'settings' ? 'settings' : Object.keys(SEG).find(t => SEG[t].some(x => x[0] === k)) || 'home';
  const last = {};
  function go(k) {
    if (SEG[k]) k = last[k] || SEG[k][0][0];
    if (k === 'mois' || k === 'global' || k === 'temps') { ui.view = 'recap'; ui.recapTab = k; } else ui.view = k;
    if (k === 'frais') ui.ndfOpen = null;
    ctx.saveUI(); ctx.render(); $('#view').scrollTop = 0;
  }

  // ---------- Le cadran : 12 heures, travail en bleu, pause en gris, dépassement en rouge ----------
  function dial(day) {
    const c = ctx.ptCalc((S.pointage || {})[day], true), h = ctx.hor(), exp = ctx.dayExpected(day), n = nowM(), wcOff = !!cfg().wcDeduit;
    const arc = (a, b, cls) => { const len = Math.min(359.9, (b - a) / 2); if (len <= 0) return ''; const st = (a % 720) / 2; return '<circle class="' + cls + '" cx="156" cy="156" r="128" pathLength="360" stroke-dasharray="' + len.toFixed(2) + ' ' + (360 - len).toFixed(2) + '" stroke-dashoffset="' + (-st).toFixed(2) + '"/>'; };
    const live = c.st === 'work' || c.st === 'pause' || c.st === 'wc';
    let arcs = '', since = null, st = null, done = 0;
    const segs = [], add1 = (t, a, b) => { if (b > a) segs.push([t, Math.round(a), Math.round(b)]); }; // [libellé, début, fin] en minutes, lus au survol
    const arcI = (a, b, cls, t) => { if (b <= a) return ''; const i = segs.length; add1(t, a, b); return arc(a, b, cls).replace('<circle ', '<circle data-i="' + i + '" '); };
    const put1 = (s, a, b) => {
      if (b <= a) return;
      if (s === 'work' || (s === 'wc' && !wcOff)) {
        const lim = a + Math.max(0, exp - done); done += b - a; // au-delà de la journée attendue : en rouge
        arcs += arcI(a, Math.min(b, lim), 'kwork' + (s === 'wc' ? ' kwc' : ''), s === 'wc' ? 'Pause WC' : 'Travail') + (b > lim ? arcI(Math.max(a, lim), b, 'kover', 'Dépassement') : '');
      } else arcs += arcI(a, b, 'kpause', s === 'wc' ? 'Pause WC' : 'Pause');
    };
    for (const e of c.ev) { const x = L.toMin(e.t); if (st) put1(st, since, x); st = e.k === 'out' ? null : e.k === 'in' || e.k === 'back' ? 'work' : e.k; since = x; }
    if (st) put1(st, since, n);
    // reste de la journée, hachuré
    const rest = Math.max(0, exp - c.work), pA = L.toMin(h.pause), pB = L.toMin(h.reprise), noon = c.ev.some(e => e.k === 'pause');
    let plan = '', end = null;
    if (live || (c.st === 'none' && exp > 0)) {
      let a = live ? n : Math.max(n, L.toMin(h.arrivee)), left = rest;
      if (c.st === 'pause') a = Math.max(n, pB);
      if (!noon && a < pB && pB > pA && left > 0) { const x = Math.max(0, Math.min(left, pA - a)); if (x) { plan += arc(a, a + x, 'kplan'); add1('Travail prévu', a, a + x); } left -= x; if (left > 0) a = Math.max(a, pB); else a += x; }
      if (left > 0) { plan += arc(a, a + left, 'kplan'); add1('Travail prévu', a, a + left); a += left; }
      end = a;
    }
    const cg = arr(S.conges).find(x => day >= x.from && day <= (x.to || x.from) && !x.demi), fer = L.ferie(day);
    let top = '', big = L.fmtMin(c.work), sub = '';
    if (c.st === 'none') { top = cg ? T('En congé') : fer ? T(fer) : exp ? T('Pas encore pointé') : T('Jour de repos'); big = exp ? hh(hm(n)) : '–'; sub = exp ? T('journée de') + ' ' + L.fmtMin(exp) : T('rien à pointer'); }
    else if (c.st === 'out') { const d = c.work - exp; top = T('Journée terminée'); sub = d ? ctx.sgn(d) + ' · ' + T('fini à') + ' ' + hh(c.last) : T('fini à') + ' ' + hh(c.last); }
    else { top = c.st === 'work' ? T('Au travail depuis') + ' ' + hh(c.since) : (c.st === 'wc' ? 'WC' : T('En pause')) + ' · ' + L.fmtMin(Math.max(0, n - L.toMin(c.since))); sub = rest > 0 ? T('départ à') + ' ' + hh(hm(end)) : c.work > exp ? ctx.sgn(c.work - exp) + ' ' + T('de dépassement') : T('journée faite'); }
    const lab = top + ', ' + big + ', ' + sub, hand = (n % 720) / 2;
    return '<div class="kdial" tabindex="0" data-segs="' + esc(JSON.stringify(segs)) + '"><svg viewBox="0 0 312 312" role="img" aria-label="' + esc(lab) + '">' +
      '<defs><mask id="kmask"><g fill="none" stroke="#fff" stroke-width="28">' + plan + '</g></mask></defs>' +
      '<circle class="kface" cx="156" cy="156" r="128"/><g class="kring" transform="rotate(-90 156 156)"><circle class="kpiste" cx="156" cy="156" r="128"/>' + arcs +
      '<g mask="url(#kmask)"><circle class="khatch" cx="156" cy="156" r="128" pathLength="360" stroke-dasharray="2 2.5"/></g></g>' +
      '<g transform="rotate(' + hand.toFixed(1) + ' 156 156)"><rect class="khand" x="153" y="6" width="6" height="44" rx="3"/></g>' +
      '<g class="knum"><text x="156" y="65">12</text><text x="251" y="161">3</text><text x="156" y="258">6</text><text x="61" y="161">9</text></g></svg>' +
      '<div class="kin"><span>' + esc(top) + '</span><b>' + esc(big) + '</b><span class="ks">' + esc(sub) + '</span></div></div>';
  }
  // Survol, toucher ou flèches du clavier : le centre du cadran décrit la portion visée
  function dialInfo() {
    const v = $('#view'); let pin = -1, cur1 = -1;
    const read = el => { try { return JSON.parse(el.dataset.segs); } catch (e) { return []; } };
    const at = (el, ev) => { // angle du pointeur → minute ; le cadran fait 12 h, on prend la portion la plus récente
      const b = el.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * 312 - 156, y = (ev.clientY - b.top) / b.height * 312 - 156, R = Math.hypot(x, y);
      if (R < 98 || R > 160) return -1;
      const m = ((Math.atan2(x, -y) * 360 / Math.PI) + 720) % 720, S1 = read(el), inn = (s, t) => { for (const q of [m, m + 720, m + 1440]) if (q >= s[1] - t && q < s[2] + t) return true; return false; };
      for (let i = S1.length - 1; i >= 0; i--) if (S1[i][2] - S1[i][1] < 12 && inn(S1[i], 4)) return i; // portions très courtes : un peu de marge
      for (let i = S1.length - 1; i >= 0; i--) if (inn(S1[i], 0)) return i;
      return -1;
    };
    const show = (el, i) => {
      const box = el.querySelector('.kin'), s = read(el)[i]; if (!box) return;
      if (!box.dataset.base) box.dataset.base = box.innerHTML;
      cur1 = s ? i : -1; el.classList.toggle('kfocus', !!s);
      el.querySelectorAll('[data-i]').forEach(c => c.classList.toggle('on', !!s && +c.dataset.i === i));
      const html = s ? '<span>' + E(s[0]) + '</span><b>' + esc(L.fmtMin(s[2] - s[1])) + '</b><span class="ks">' + esc(hh(hm(s[1])) + ' → ' + hh(hm(s[2]))) + '</span>' : box.dataset.base;
      if (box.dataset.now !== html) { box.dataset.now = html; box.innerHTML = html; }
    };
    const dialOf = ev => ev.target.closest && ev.target.closest('.kdial');
    v.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; const el = dialOf(ev); if (el) { const i = at(el, ev); el.style.cursor = i >= 0 ? 'pointer' : ''; show(el, i >= 0 ? i : pin); } });
    v.addEventListener('pointerout', ev => { if (ev.pointerType !== 'mouse') return; const el = dialOf(ev); if (el && !el.contains(ev.relatedTarget)) show(el, pin); });
    v.addEventListener('click', ev => { const el = dialOf(ev), all = $('.kdial'); if (!el) { pin = -1; if (all && cur1 >= 0) show(all, -1); return; } const i = at(el, ev); pin = i === pin ? -1 : i; show(el, pin); });
    v.addEventListener('keydown', ev => { const el = dialOf(ev); if (!el || !/^(ArrowLeft|ArrowRight|Escape)$/.test(ev.key)) return; ev.preventDefault(); const n = read(el).length; if (!n) return; pin = ev.key === 'Escape' ? -1 : ev.key === 'ArrowRight' ? (cur1 + 1) % n : (cur1 <= 0 ? n : cur1) - 1; show(el, pin); });
    return { keep: () => { const el = $('.kdial'); if (el && pin >= 0) show(el, pin); else pin = -1; } }; // le cadran est redessiné chaque minute : la portion choisie reste affichée
  }
  function punch(day) {
    const c = ctx.ptCalc((S.pointage || {})[day], true), h = ctx.hor(), exp = ctx.dayExpected(day);
    const b = (k, lab, cls) => '<button type="button" class="btn ptb ' + (cls || '') + '" data-act="pt" data-k="' + k + '">' + E(lab) + '</button>';
    let r = '';
    if (c.st === 'none') r = b('in', 'Arrivée', exp ? 'pri' : '');
    else if (c.st === 'work') { const fin = c.ev.some(e => e.k === 'pause') || nowM() >= L.toMin(h.reprise) || c.work >= exp; r = fin ? b('out', 'Départ', 'pri') + b('wc', 'WC', 'pt2') + b('pause', 'Pause', 'pt2') : b('pause', 'Pause', 'pri') + b('wc', 'WC', 'pt2') + b('out', 'Départ', 'pt2'); }
    else if (c.st === 'out') r = b('back', 'Je reprends');
    else r = b('back', 'Reprise', 'pri') + b('out', 'Départ', 'pt2');
    return '<div class="kpunch">' + r + '</div>';
  }
  function week() {
    const td = L.todayISO(), ws = L.weekStart(td); let wk = 0, we = 0, h = '';
    for (let i = 0; i < 7; i++) {
      const d = L.addDays(ws, i), b = ctx.dayBal(d), w = b.c.work, has = b.c.ev.length > 0; we += b.exp; wk += w;
      if (i > 4 && !has) continue;
      const max = Math.max(b.exp, w, 60), base = Math.min(w, b.exp), ov = Math.max(0, w - b.exp);
      const lab = has ? L.fmtMin(w) : L.ferie(d) ? T('férié') : !b.exp ? T('congé') : d < td ? T('non pointé') : T('prévu');
      h += '<button type="button" class="kbar' + (d === td ? ' auj' : '') + '" data-act="ptDay" data-k="' + d + '"><span class="kt">' + esc(lab) + '</span><span class="kb"><i class="o" style="height:' + (ov / max * 100).toFixed(1) + '%"></i><i style="height:' + (base / max * 100).toFixed(1) + '%"></i></span><span class="kl">' + esc(L.JOURS[L.dow(d)].slice(0, 3)) + '</span></button>';
    }
    return card('Semaine en cours', '<span class="ctr"><span>' + esc(L.fmtMin(wk) + ' / ' + L.fmtMin(we)) + '</span></span>', '<div class="kweek">' + h + '</div>' + '<div class="btns kend">' + btn('Toutes mes heures', 'kgo', 'temps', 'sm') + btn('Historique', 'ptHist', null, 'sm') + '</div>');
  }
  function sortCard() {
    const B = ctx.balances(), P = B.pending, r = B.aChoisir[0];
    const reste = !r ? '' : card('Reste d\'heure sup à classer', '<span class="ctr"><span>1 ' + E('sur') + ' ' + B.aChoisir.length + '</span></span>',
      '<div class="kline"><button type="button" class="lnk" data-act="ptDay" data-k="' + r.iso + '">' + esc(longDay(r.iso)) + '</button><b class="kred">+' + esc(L.fmtMin(r.min)) + '</b></div>' +
      '<div class="btns">' + [['garde', 'Au solde', 'kble'], ['oubli', 'Oublier', '']].map(([k, l, c]) => '<button type="button" class="btn ' + c + '" data-act="reste" data-k="' + esc(k + ':' + r.ids.join(',')) + '">' + E(l) + '</button>').join('') + '</div>' +
      '<p class="small muted">' + E('Au solde : rattrape les jours plus courts. Oublier : pas compté, mais gardé en historique.') + '</p>');
    if (!P.length) return reste;
    const b = P[P.length - 1], ch = (k, l, cls) => '<button type="button" class="btn ' + cls + '" data-act="ptChoice" data-k="' + esc(k + ':' + b.iso) + '">' + E(l) + '</button>';
    return card('Dépassements à classer', '<span class="ctr"><span>1 ' + E('sur') + ' ' + P.length + '</span></span>',
      '<div class="kline"><button type="button" class="lnk" data-act="ptDay" data-k="' + b.iso + '">' + esc(longDay(b.iso)) + '</button><b class="kred">+' + esc(L.fmtMin(b.over)) + '</b></div>' +
      '<div class="btns k3">' + ch('cree', 'Heure sup', 'kcor') + ch('compte', 'Au solde', 'kble') + ch('ignore', 'Ignorer', '') + '</div>' +
      '<p class="small muted">' + E('Heure sup : payée. Au solde : rattrape les jours plus courts. Ignorer : pas compté.') + '</p>') + reste;
  }
  function todo() {
    const it = ctx.reminders().map(([k, msg, b]) => '<div class="ktodo"><span>' + esc(msg) + '</span><button type="button" class="x" data-act="rmdX" data-k="' + esc(k) + '" aria-label="' + E('Masquer') + '">×</button>' + (b ? '<div class="btns">' + b + '</div>' : '') + '</div>');
    const dr = arr(S.ndf || {}).filter(n => n.statut !== 'remise'), miss = dr.reduce((s, n) => s + ctx.noteMissing(n), 0), due = ctx.abosDus();
    if (dr.length || due.length) it.push('<div class="ktodo"><span>' + esc([dr.length ? dr.length + ' note' + (dr.length > 1 ? 's' : '') + ' à remettre' + (miss ? ', ' + miss + ' facture' + (miss > 1 ? 's' : '') + ' manquante' + (miss > 1 ? 's' : '') : '') + '.' : '', due.map(x => x.label + ' du ' + ctx.dFr(x.date) + ' à ajouter.').join(' ')].filter(Boolean).map(T).join(' ')) + '</span><div class="btns">' + btn('Ouvrir les frais', 'goFrais', null, 'sm') + '</div></div>');
    const sans = arr(S.conges).filter(c => (c.kind === 'cp' || c.kind === 'special') && c.from >= L.todayISO() && !(c.demande && S.docs[c.demande]));
    if (sans.length) it.push('<div class="ktodo"><span>' + E('Congés à venir sans demande signée :') + ' ' + sans.length + '</span><div class="btns">' + btn('Voir les congés', 'kgo', 'cg', 'sm') + '</div></div>');
    return card('À faire', it.length ? '<span class="ctr"><span>' + it.length + '</span></span>' : '', it.length ? it.join('') : '<p class="muted">' + E('Tout est à jour.') + '</p>');
  }
  function news() {
    if (ctx.connu || get(SEEN, '') || mem[SEEN] || cfg().demo) return '';
    return card('Nouvel affichage', '', '<p class="small">' + E('Tes données n\'ont pas changé. Tu peux revenir à l\'ancien affichage à tout moment : bouton rond en haut à droite, puis Appli.') + '</p><div class="btns">' + btn('J\'ai compris', 'kseen', null, 'pri sm') + btn('Revenir à l\'ancien', 'kaff', 'classique', 'sm') + '</div>', 'sug');
  }

  // ---------- Jour ----------
  function vJour() {
    const day = L.todayISO(), m = L.monthOf(day), p = (S.pointage || {})[day], c = ctx.ptCalc(p, true), B = ctx.balances();
    const { d, prime } = ctx.derived(), n = ctx.netFor(m, d, prime), home = blocks(ctx.vHome());
    const evs = c.ev.length ? card('Pointages du jour', lnk('Modifier', 'ptEdit', day), '<div class="kev">' + c.ev.map(e => '<span class="pt-' + esc(e.k) + '"><b>' + esc(hh(e.t)) + '</b><small>' + E(ctx.PT_LBL[e.k] || e.k) + '</small></span>').join('') + '</div><p class="small muted">' + E('Pauses') + ' ' + esc(L.fmtMin(c.pause)) + (c.nwc ? ' · WC ' + esc(L.fmtMin(c.wc)) : '') + '</p>') : '<div class="btns kend">' + btn('J\'ai oublié de pointer', 'ptEdit', day, 'sm') + btn('Historique', 'ptHist', null, 'sm') + '</div>';
    const main = news() + dial(day) + punch(day) + evs + sortCard() + week() +
      '<div class="ktiles">' + tile('Solde d\'heures', ctx.sgn(B.tot) || '0 h', B.tot < 0 ? T('à rattraper') : B.tot > 0 ? T('d\'avance') : T('à l\'équilibre'), 'kgo', 'temps', 'dark') +
      tile(n.reel != null ? 'Net payé' : 'Net du mois', L.fmtEur(n.reel != null ? n.reel : n.est.netPaye), n.reel != null ? T('bulletin') : T('estimé après impôt'), 'kgo', 'mois') + '</div>' +
      todo() + pick(home, 'Téléphone d\'astreinte') + pick(home, 'Dernières saisies');
    if (!wide.matches) return main;
    return '<div class="k3col"><div>' + main + '</div><div><h2 class="kh">' + E('Mois') + '</h2>' + calBody() + '</div><div><h2 class="kh">' + E('Paie') + '</h2>' + paieHead() + pick(blocks(ctx.vMonth()), 'Calculé vs bulletin') + '<div class="btns kend">' + btn('Voir la paie', 'kgo', 'mois', 'sm') + btn('Stats', 'kgo', 'stats', 'sm') + '</div></div></div>';
  }

  // ---------- Mois : calendrier ----------
  function calBody() {
    const { d, dayMap } = ctx.derived(), c = d.cfg, m = ui.calMonth, td = L.todayISO(), first = m + '-01', lastD = L.addDays(L.addMonths(m, 1) + '-01', -1);
    const cg = {}; for (const x of d.conges) for (const y of L.congeDays(x, c)) cg[y.date] = x;
    const by = {}; for (const e of d.entries) (by[e.date] = by[e.date] || []).push(e);
    if (!ui.calDay || L.monthOf(ui.calDay) !== m) ui.calDay = L.monthOf(td) === m ? td : first;
    let g = '', w = 0, x = 0;
    for (let i = 0, off = (L.dow(first) + 6) % 7; i < off; i++) g += '<span></span>';
    for (let s = first; s <= lastD; s = L.addDays(s, 1)) {
      const b = ctx.dayBal(s), has = b.c.ev.length > 0, fer = L.ferie(s), k = cg[s], en = by[s] || [], we = L.dow(s) === 0 || L.dow(s) === 6;
      if (has && b.done) { w += b.c.work; x += b.exp; }
      const pc = has ? Math.min(100, b.exp ? Math.min(b.c.work, b.exp) / b.exp * 100 : 0) : 0, ov = has && b.over ? Math.max(8, Math.min(60, b.over / Math.max(b.exp, 60) * 100)) : en.length ? 14 : 0;
      const min = en.reduce((q, e) => q + (+e.duree || 0), 0), who = dayMap[s];
      const lab = [longDay(s), has ? L.fmtMin(b.c.work) : '', fer ? T(fer) : '', k ? T('Congé') : '', min ? T('Heures saisies') + ' ' + L.fmtMin(min) : '', who ? T('Astreinte') + ' ' + who : ''].filter(Boolean).join(', ');
      g += '<button type="button" class="kd' + (s === ui.calDay ? ' ksel' : '') + (s === td ? ' auj' : '') + (we || fer ? ' off' : '') + (k ? ' cg' : '') + '" data-act="kday" data-k="' + s + '" aria-label="' + esc(lab) + '"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="kp" cx="20" cy="20" r="16"/>' + (pc ? '<circle class="kw" cx="20" cy="20" r="16" pathLength="100" stroke-dasharray="' + pc.toFixed(1) + ' 100"/>' : '') + (ov ? '<circle class="ko" cx="20" cy="20" r="16" pathLength="100" stroke-dasharray="' + ov.toFixed(1) + ' 100"/>' : '') + '</svg><b>' + (+s.slice(8)) + '</b><small>' + (min ? esc(L.fmtMin(min).replace(/ /g, '')) : fer ? E('férié') : who ? (who === c.moi ? '<i></i>' : esc(who.slice(0, 3))) : '') + '</small></button>';
    }
    const s = ui.calDay, b = ctx.dayBal(s), has = b.c.ev.length > 0, k = cg[s], who = dayMap[s];
    const facts = [L.ferie(s) ? T('Férié :') + ' ' + T(L.ferie(s)) : '', who ? T('Astreinte') + ' : ' + (who === c.moi ? T('C\'est toi') : who) : ''].filter(Boolean);
    const day = card('', '', '<div class="ct"><span>' + esc(longDay(s)) + '</span>' + lnk(has ? 'Détail' : 'Pointer ce jour', has ? 'ptDay' : 'ptEdit', s) + '</div>' +
      '<div class="grid3 ptt">' + ctx.stat('Travaillé', L.fmtMin(b.c.work)) + ctx.stat('Attendu', L.fmtMin(b.exp)) + ctx.stat('Solde', has && b.done ? ctx.sgn(b.eff) || '0 h' : b.rest ? ctx.sgn(b.rest) : '–') + '</div>' + (facts.length ? '<p class="small muted">' + esc(facts.join(' · ')) + '</p>' : '') +
      (by[s] || []).map(ctx.rowHTML).join('') + (k ? ctx.rowHTML(Object.assign({ type: 'conge', date: k.from }, k)) : '') +
      '<div class="btns kend">' + btn('+ Heure sup', 'kadd', 'hs:' + s, 'sm kcor') + btn('+ Intervention', 'kadd', 'ast:' + s, 'sm kamb') + btn('+ Congé', 'kadd', 'cg:' + s, 'sm kver') + '</div>');
    return mnav('calMonth', m) + '<section class="card kcal"><div class="kgrid kdn">' + [1, 2, 3, 4, 5, 6, 0].map(i => '<span>' + esc(L.JOURS[i].charAt(0).toUpperCase()) + '</span>').join('') + '</div><div class="kgrid">' + g + '</div>' +
      '<div class="kleg"><span><i class="w"></i>' + E('Travaillé') + '</span><span><i class="o"></i>' + E('Dépassement ou saisie') + '</span><span><i class="g"></i>' + E('Congé') + '</span><span><i class="a"></i>' + E('Ton astreinte') + '</span></div></section>' + day +
      '<button type="button" class="card kwide" data-act="kheures" data-k="' + m + '"><span>' + E('Travaillé ce mois') + '<b>' + esc(L.fmtMin(w)) + '</b></span><span>' + E('Attendu') + '<b>' + esc(L.fmtMin(x)) + '</b></span><span>' + E('Écart') + '<b class="' + (w < x ? 'neg' : 'pos') + '">' + esc(ctx.sgn(w - x) || '0 h') + '</b></span></button>' +
      pick(blocks(ctx.vCal()), 'Planning d\'astreinte');
  }

  // ---------- Mois : congés ----------
  function vConges() {
    const d = ctx.derived().d, c = d.cfg, td = L.todayISO(), m = L.monthOf(td), cp = L.cpLedger(d.conges, c, m, true), P = L.periodOf(m);
    const p1 = cp.per[P - 1] || { solde: 0 }, p0 = cp.per[P] || { solde: 0, acq: 0 }; let old = 0; for (const k in cp.per) if (+k < P - 1) old += cp.per[k].solde;
    const av = +cp.avenir || 0, tot = cp.total, jet = Math.max(0, Math.min(40, tot)), pos = Math.min(20, av);
    let tk = ''; for (let i = 0; i < Math.floor(jet); i++) tk += '<i></i>'; if (jet % 1 >= .25) tk += '<i class="h"></i>'; for (let i = 0; i < Math.round(pos); i++) tk += '<i class="p"></i>';
    const list = arr(S.conges).map(x => Object.assign({ type: 'conge', date: x.from }, x)).sort((a, b) => a.from < b.from ? 1 : -1);
    const fut = list.filter(x => (x.to || x.from) >= td).reverse(), past = list.filter(x => (x.to || x.from) < td);
    return card('', '', '<div class="kbig"><small>' + E('Congés payés disponibles') + '</small><b>' + esc(L.fmtJ(tot)) + '</b><span>' + esc(av ? T('après') + ' ' + L.fmtJ(av) + ' ' + T('posés à venir') : T('rien de posé à venir')) + '</span></div><div class="kjet" aria-hidden="true">' + tk + '</div>' +
      (pos ? '<div class="kleg"><span><i class="g"></i>' + E('Disponible') + '</span><span><i class="p"></i>' + E('Déjà posé') + '</span></div>' : '')) +
      '<div class="btns kfull">' + btn('Poser un congé', 'newForm', 'conge', 'pri') + '</div>' +
      '<div class="grid2">' + ctx.stat('N-1 à poser', L.fmtJ(p1.solde + old), 'avant le 31/05/' + (P + 1)) + ctx.stat('N en cours', L.fmtJ(p0.solde), 'acquis ' + L.fmtJ(p0.acq || 0)) + '</div>' +
      card('À venir', '', fut.length ? fut.map(ctx.rowHTML).join('') : '<p class="muted">' + E('Aucun congé posé.') + '</p>') +
      card('Pris', '', past.length ? past.slice(0, ui.cgAll ? 999 : 12).map(ctx.rowHTML).join('') + (past.length > 12 && !ui.cgAll ? '<div class="btns kend">' + btn('Tout afficher', 'kall', null, 'sm') + '</div>' : '') : '<p class="muted">' + E('Rien pour l\'instant.') + '</p>') +
      pick(blocks(ctx.vGlobal()), 'Congés par période');
  }

  // ---------- Paie ----------
  function paieHead() {
    const { d, prime } = ctx.derived(), c = d.cfg, m = ui.month, n = ctx.netFor(m, d, prime), e = n.est, pr = prime.prime[m] || 0, au = ctx.autresFor(m), hs = n.rec.montantHS;
    const steps = [['Salaire de base', e.base, 'b'], ['Heures sup', hs, 'r'], ['Majoration dimanche / férié', n.rec.montantDim || 0, 'r'], ['Prime d\'astreinte', pr, 'a'], ['Autres primes', au, 'b'], ['Cotisations salariales', -e.cotis, 'm'], ['Remboursement transport', e.transport || 0, 'b'], ['Mutuelle (part salariale)', -(e.mutuelle || 0), 'm'], ['Impôt à la source', -e.pas, 'm']].filter(s => Math.abs(s[1]) > .004);
    const max = Math.max(1, e.brut + (e.transport || 0)); let run = 0, rows = '';
    for (const [l, v, k] of steps) { const a = Math.min(run, run + v), w = Math.abs(v); run += v; rows += '<div class="kw1"><span>' + E(l) + '</span><b>' + esc((v < 0 ? '−' : '') + L.fmtEur(Math.abs(v))) + '</b><i><u class="' + k + '" style="left:' + (Math.max(0, a) / max * 100).toFixed(2) + '%;width:' + Math.max(.6, w / max * 100).toFixed(2) + '%"></u></i></div>'; }
    rows += '<div class="kw1 tot"><span>' + E('Net estimé') + '</span><b>' + esc(L.fmtEur(e.netPaye)) + '</b><i><u class="n" style="left:0;width:' + (Math.max(0, e.netPaye) / max * 100).toFixed(2) + '%"></u></i></div>';
    const bd = ctx.bulDoc(m);
    return mnav('month', m) + '<section class="card kdark"><small>' + E(n.reel != null ? 'Net payé' : 'Net estimé') + '</small><b class="kbn">' + esc(L.fmtEur(n.reel != null ? n.reel : e.netPaye)) + '</b><span>' + esc(n.reel != null ? T('bulletin · estimé ') + L.fmtEur(e.netPaye) : T('brut') + ' ' + L.fmtEur(e.brut) + ' · ' + T('après impôt')) + '</span>' +
      '<div class="btns">' + (bd ? '<button type="button" class="btn sm" data-view="' + esc(bd.id) + '">' + E('Voir le bulletin (PDF)') + '</button>' : '') + btn(n.b ? 'Modifier le bulletin' : 'Importer le bulletin', 'editBul', m, 'sm') + '</div></section>' +
      card('Du brut au net', '', '<div class="kwf">' + rows + '</div>');
  }
  function gauge() {
    if (!L.rules || !L.hsYear) return '';
    const R = L.rules(cfg()), y = ui.month.slice(0, 4), u = L.hsYear(arr(S.entries), y); if (!R.contingent) return '';
    return card('Contingent annuel', '<span class="ctr"><span>' + esc(L.fmtH(u) + ' / ' + R.contingent + ' h') + '</span></span>', '<div class="kg"><i style="width:' + Math.min(100, u / R.contingent * 100).toFixed(1) + '%" class="' + (u > R.contingent ? 'o' : '') + '"></i></div><p class="small muted">' + E('Heures sup utilisées en') + ' ' + esc(y) + '.</p>');
  }
  function vPaie() {
    const B = blocks(ctx.vMonth()), S0 = blocks(ctx.vSettings());
    const known = ['Salaire du mois', 'Calculé vs bulletin', 'Détail par semaine', 'Congés du mois', 'Exporter ce mois', 'Mail récapitulatif'];
    const warn = B.filter(b => b.el.classList.contains('rmd')).map(b => b.html).join('');
    // blocs sans titre (totaux) ou inconnus : toujours affichés, pour ne rien perdre
    const other = B.filter(b => !b.el.classList.contains('mnav') && !b.el.classList.contains('rmd') && !known.some(k => b.title.startsWith(k))).map(b => b.html).join('');
    const { d } = ctx.derived(), pl = ctx.primesOf(ui.month);
    return paieHead() + warn + other + (pl.length ? card('Primes exceptionnelles', '', pl.map(ctx.rowHTML).join('')) : '') + pick(B, known[0]) + pick(B, known[1]) + pick(B, known[2]) + gauge() + pick(B, known[3]) + pick(B, known[5]) + pick(B, known[4]) + pick(S0, 'Bulletins de paie');
  }

  // ---------- Réglages : les cartes existantes, rangées en 4 groupes ----------
  const GR = [['contrat', 'Contrat', ['Salaire', 'Convention', 'Heures sup', 'Astreinte', 'Congés', 'Estimation', 'Identité', 'Récap et mail']], ['rappels', 'Rappels', ['Pointage et rappels', 'Pointer', 'Lieu', 'Pointage selon', 'Bureau', 'Rappel']], ['donnees', 'Données', ['Modèles', 'Données', 'Sauvegarde', 'Synchro', 'Bulletins', 'Verrou', 'Sécurité', 'Données de démonstration']], ['appli', 'Appli', ['Affichage', 'Langue', 'Aide', 'Appli', 'Application', 'Version']]];
  function vReglages() {
    const B = blocks(ctx.vSettings()), g = ui.setTab || 'contrat';
    const of = b => { let best = null, n = 0; for (const [k, , ts] of GR) for (const x of ts) if (b.title.startsWith(x) && x.length > n) { best = k; n = x.length; } return best || 'appli'; };
    return '<div class="seg kseg k4">' + GR.map(([k, l]) => '<button type="button" data-act="kset" data-k="' + k + '" class="' + (g === k ? 'on' : '') + '">' + E(l) + '</button>').join('') + '</div>' + B.filter(b => of(b) === g).map(b => b.html).join('');
  }
  // Carte présente dans les deux affichages
  function affCard() {
    const s = (act, items, v) => '<div class="seg">' + items.map(([k, l]) => '<button type="button" data-act="' + act + '" data-k="' + k + '" class="' + (v === k ? 'on' : '') + '">' + E(l) + '</button>').join('') + '</div>';
    return '<section class="card"><div class="ct">Affichage</div>' + s('kaff', [['cadran', 'Cadran (nouveau)'], ['classique', 'Classique (ancien)']], on() ? 'cadran' : 'classique') +
      (on() ? '<p class="small muted">' + E('Barre de menu sur téléphone') + '</p>' + s('kbarre', [['bas', 'En bas'], ['haut', 'En haut']], bar()) : '') +
      '<p class="small muted">' + E('Glisser le doigt pour passer à la page suivante') + '</p>' + s('kglisse', [['gauche', 'Vers la gauche'], ['droite', 'Vers la droite'], ['non', 'Désactivé']], sens()) +
      '<small class="muted">' + E('Change seulement la présentation, sur cet appareil. Tes données restent les mêmes dans les deux affichages.') + '</small></section>';
  }

  // ---------- Une phrase → le bon formulaire, prérempli ----------
  const flat = s => [...s].map(ch => ch.normalize('NFD')[0] || ch).join('').toLowerCase().replace(/’/g, '\'');
  const MOISN = ['janvier|january|jan', 'fevrier|february|fev|feb', 'mars|march|mar', 'avril|april|apr', 'mai|may', 'juin|june', 'juillet|july', 'aout|august|aug', 'septembre|september|sept', 'octobre|october|oct', 'novembre|november|nov', 'decembre|december|dec'];
  const JR = ['dimanche|sunday', 'lundi|monday', 'mardi|tuesday', 'mercredi|wednesday', 'jeudi|thursday', 'vendredi|friday', 'samedi|saturday'];
  function parse(raw) {
    raw = String(raw || '').slice(0, 300).normalize('NFC'); let s = flat(raw), o = raw; const td = L.todayISO();
    if (s.length !== o.length) o = s;
    const cut = m => { s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length); o = o.slice(0, m.index) + ' '.repeat(m[0].length) + o.slice(m.index + m[0].length); };
    const take = re => { const m = s.match(re); if (m) cut(m); return m; };
    let kind = null;
    if (/\b(astreinte|intervention|on-?call|appele|telephone d)/.test(s)) kind = 'ast';
    else if (/\b(conges?|vacances|absent|absente|absence|je m'absente|leave|holiday|day off|rtt)\b/.test(s)) kind = 'cg';
    else if (/€|\b(euros?|eur|facture|resto|restaurant|repas|taxi|train|hotel|parking|peage|lunch|receipt|expense)\b/.test(s)) kind = 'fr';
    else if (/\b(bulletin|fiche de paie|payslip)\b/.test(s)) kind = 'bul';
    else if (/\b(pointage|pointer|pointe|clock)/.test(s)) kind = 'pt';
    const r = { kind, date: td, to: null, plages: [], duree: null, montant: null, demi: '', desc: '' };
    let m;
    // montant
    if ((m = take(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|eur\b)/)) || (kind === 'fr' && (m = take(/€\s*(\d+(?:[.,]\d{1,2})?)/)))) { r.montant = +m[1].replace(',', '.'); if (!kind) kind = r.kind = 'fr'; }
    // dates
    const sh = n => L.addDays(td, n), valid = (y, mo, d) => { const x = y + '-' + L.pad(mo) + '-' + L.pad(d); return mo >= 1 && mo <= 12 && d >= 1 && L.iso(L.D(x)) === x ? x : null; };
    const near = (d, mo) => { const y = +td.slice(0, 4); let best = null; for (const yy of [y - 1, y, y + 1]) { const x = valid(yy, mo, d); if (x && (!best || Math.abs(L.D(x) - L.D(td)) < Math.abs(L.D(best) - L.D(td)))) best = x; } return best; };
    const mi = n => MOISN.findIndex(x => x.split('|').includes(n)) + 1, MR = '(' + MOISN.join('|') + ')\\.?\\b';
    let dated = false; const set = x => { if (x) { r.date = x; dated = true; } };
    if ((m = take(new RegExp('\\b(?:du|from)\\s+(\\d{1,2})(?:er)?(?:\\s+' + MR + ')?\\s+(?:au|to)\\s+(\\d{1,2})(?:er)?(?:\\s+' + MR + ')?')))) { const m2 = m[4] ? mi(m[4]) : m[2] ? mi(m[2]) : +td.slice(5, 7), m1 = m[2] ? mi(m[2]) : m2; set(near(+m[1], m1)); let e = near(+m[3], m2); if (e && e < r.date) e = valid(+e.slice(0, 4) + 1, m2, +m[3]); r.to = e; }
    else if ((m = take(/\b(?:le\s+)?(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?\b/))) set(m[3] ? valid(m[3].length === 2 ? '20' + m[3] : m[3], +m[2], +m[1]) : near(+m[1], +m[2]));
    else if ((m = take(new RegExp('\\b(?:le\\s+)?(\\d{1,2})(?:er)?\\s+' + MR)))) set(near(+m[1], mi(m[2])));
    else if (take(/\bavant[- ]hier\b/)) set(sh(-2)); else if (take(/\b(hier|yesterday)\b/)) set(sh(-1)); else if (take(/\b(demain|tomorrow)\b/)) set(sh(1)); else if (take(/\b(aujourd'hui|today|ce matin|ce soir|tonight|cet aprem)\b/)) set(td);
    else for (let i = 0; i < 7; i++) if ((m = take(new RegExp('\\b(' + JR[i] + ')\\b(\\s+(prochain|dernier))?')))) { let n = (i - L.dow(td) + 7) % 7; const fut = m[3] === 'prochain' || (kind === 'cg' && m[3] !== 'dernier'); n = fut ? n || 7 : n - 7; if (!fut && n === -7 && !m[3]) n = 0; set(sh(n)); break; }
    // horaires puis durée
    const TM = '(\\d{1,2})\\s*(?:h|:)\\s*(\\d{2})?';
    if ((m = take(new RegExp('\\b(?:de\\s+|from\\s+)?' + TM + '\\s*(?:a|-|–|to|jusqu\'a)\\s*' + TM)))) { const a = [+m[1], +(m[2] || 0)], b = [+m[3], +(m[4] || 0)]; if (a[0] < 24 && b[0] < 24 && a[1] < 60 && b[1] < 60) r.plages = [[L.pad(a[0]) + ':' + L.pad(a[1]), L.pad(b[0]) + ':' + L.pad(b[1])]]; }
    else if ((m = take(/\b(\d{1,2})\s*h(?:eures?|ours?)?\s*(\d{2})?\b/)) ) r.duree = +m[1] * 60 + +(m[2] || 0);
    else if ((m = take(/\b(\d{1,2})[.,](\d)\s*h\b/))) r.duree = Math.round((+m[1] + +m[2] / 10) * 60);
    else if ((m = take(/\b(\d{1,3})\s*min(?:utes?)?\b/))) r.duree = +m[1];
    if (/\b(demi|half)/.test(s) || (kind === 'cg' && /\b(matin|morning|apres-midi|aprem|afternoon)\b/.test(s))) r.demi = /\b(apres-midi|aprem|afternoon)\b/.test(s) ? 'aprem' : 'matin';
    if (!kind) kind = r.kind = r.duree || r.plages.length ? 'hs' : null;
    // description : ce qui reste, sans les mots de liaison
    for (const re of [/\b(heures?|hours?|h)?\s*\b(sup+s?|supplementaires?|overtime)\b/, /\b(astreinte|intervention|on-?call)\b/, /\b(conges?|vacances|absente?|leave|day off)\b/, /\b(demi-journee|half day|demi)\b/, /\b(soir|matin|apres-midi|aprem|nuit|evening|morning|afternoon|night|last)\b/, /\b(j'ai (?:fait|paye|fini)|on m'a appele|i did|i paid|je m'absente|je serai)\b/]) if (!(kind === 'fr')) take(re); else if (/paye|paid/.test(re.source)) take(re);
    r.desc = o.replace(/\s+/g, ' ').replace(/^[\s,;:.\-–]+|[\s,;:\-–]+$/g, '').replace(/^(?:(?:de|du|d'|pour|le|la|un|une|en|a|à|chez|for|the|at)\s+)+(?=\S)/i, x => /chez|at /i.test(x) ? x : '').trim();
    if (r.desc) r.desc = cap(r.desc); if (r.desc.length < 2) r.desc = '';
    r.dated = dated; return r;
  }
  const KN = { hs: 'Heure sup', ast: 'Astreinte', cg: 'Congé', fr: 'Dépense', bul: 'Bulletin de paie', pt: 'Pointage' };
  function resume(r) {
    if (!r.kind) return '';
    const dur = r.duree || (r.plages.length ? L.plagesMin(r.plages) : 0), un = r.date === L.todayISO() ? T('aujourd\'hui') : longDay(r.date);
    return [T(KN[r.kind]), r.kind === 'bul' ? '' : r.to ? longDay(r.date) + ' → ' + longDay(r.to) : un, r.demi ? T('demi-journée') : '', r.plages.length ? r.plages.map(p => p.map(hh).join(' → ')).join(', ') : '', dur ? L.fmtMin(dur) : '', r.montant != null ? L.fmtEur(r.montant) : '', r.kind === 'cg' || r.kind === 'bul' || r.kind === 'pt' ? '' : r.desc].filter(Boolean).join(' · ');
  }
  function openParsed(r) {
    const pl = r.plages && r.plages.length ? r.plages : [['', '']];
    if (r.kind === 'hs') ctx.formHS(null, { date: r.date, plages: pl, duree: r.duree, desc: r.desc });
    else if (r.kind === 'ast') { const ef = r.duree || (r.plages.length ? L.plagesMin(r.plages) : null); ctx.formAst(null, { date: r.date, plages: pl, statut: 'Terminé', prio: 'Moyen', effMin: ef, duree: ef ? Math.ceil(ef / 60) * 60 : null, desc: r.desc }); }
    else if (r.kind === 'cg') ctx.formConge(null, { from: r.date, to: r.to || r.date, kind: 'cp', demi: r.to ? '' : r.demi, note: '' });
    else if (r.kind === 'fr') ctx.formLigne(null, null, Object.assign({ date: r.date, nature: r.desc }, r.montant != null ? { montant: r.montant } : {}));
    else if (r.kind === 'bul') ctx.openBulletin(L.addMonths(L.monthOf(L.todayISO()), -1));
    else ctx.ptEdit(r.date);
  }
  function openPlus() {
    const g = (k, l, s, cls) => '<button type="button" data-k="' + k + '" class="' + cls + '"><b>' + E(l) + '</b><small>' + E(s) + '</small></button>';
    const f = ctx.openSheet('Que s\'est-il passé ?', '<label class="fld kphrase"><span>' + E('Raconte en une phrase') + '</span><input name="phrase" autocomplete="off" enterkeyhint="go" maxlength="300" placeholder="' + E('2h sup hier, mise en prod') + '"></label><div class="preview" id="kprev" aria-live="polite"></div><button class="btn pri kgo" value="go" id="kgo" hidden>' + E('Continuer') + '</button>' +
      '<div class="pick kpick">' + g('hs', 'J\'ai fini plus tard', 'Heure sup', 'kcor') + g('ast', 'On m\'a appelé', 'Intervention d\'astreinte', 'kamb') + g('cg', 'Je m\'absente', 'Congé, absence', 'kver') + g('fr', 'J\'ai payé quelque chose', 'Note de frais', 'kble') + g('bul', 'J\'ai reçu un bulletin', 'PDF lu tout seul', 'kamb') + g('doc', 'J\'ai un papier à ranger', 'Facture, courrier', '') + g('pt', 'J\'ai oublié de pointer', 'Corriger la journée', 'kble') + g('pr', 'J\'ai une prime', 'Prime exceptionnelle', '') + g('pl', 'Tour d\'astreinte', 'Qui a le téléphone', 'kamb') + g('paste', 'Coller un tableau', 'Interventions depuis un tableur', '') + '</div>',
      async form => { const r = parse(form.elements.phrase.value); if (!r.kind) { ctx.toast(T('Je n\'ai pas compris : choisis un geste ci-dessous'), true); return false; } ctx.closeSheet(); openParsed(r); return false; });
    f.querySelector('header button[value=save]').remove(); // sinon la touche Entrée viserait ce bouton
    const inp = f.elements.phrase; inp.oninput = () => { const x = resume(parse(inp.value)); f.querySelector('#kprev').textContent = x; f.querySelector('#kgo').hidden = !x; };
    f.querySelector('.kpick').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; ctx.closeSheet(); const k = b.dataset.k; if (k === 'doc') ctx.addDoc(); else if (k === 'pr') ctx.formPrime(null, null); else if (k === 'pl') ctx.formPlan(null, null); else if (k === 'paste') ctx.openPaste(); else if (k === 'fr') ctx.formLigne(null, null); else if (k === 'pt') ctx.ptEdit(L.todayISO()); else if (k === 'bul') openParsed({ kind: 'bul' }); else add(k + ':' + L.todayISO()); };
  }
  function add(x) { const [k, d] = x.split(/:(.*)/); if (k === 'hs') ctx.formHS(null, { date: d, plages: [['', '']], duree: null, desc: '' }); else if (k === 'ast') ctx.formAst(null, { date: d, plages: [['', '']], statut: 'Terminé', prio: 'Moyen', effMin: null, duree: null }); else ctx.formConge(null, { from: d, to: d, kind: 'cp', demi: '', note: '' }); }

  // ---------- Barre de menu et en-tête ----------
  const ic = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const ICON = { home: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'), tmois: ic('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'), tpaie: ic('<path d="M17 6.5A7 7 0 1 0 17 17.5M4 10.500h9M4 13.500h9"/>'), tpap: ic('<path d="M6 3h8l5 5v13H6z"/><path d="M13.500 3v6H19M9 13.500h7M9 17h5"/>') };
  const bars = document.createElement('div'); bars.id = 'knav'; bars.setAttribute('role', 'navigation');
  bars.innerHTML = [['home', 'Jour'], ['tmois', 'Mois'], ['+', ''], ['tpaie', 'Paie'], ['tpap', 'Papiers']].map(([k, l]) => k === '+' ? '<button type="button" class="kplus" data-k="+" aria-label="Ajouter">' + ic('<path d="M12 5v14M5 12h14"/>') + '</button>' : '<button type="button" data-k="' + k + '">' + ICON[k] + '<span>' + l + '</span></button>').join('');
  bars.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.k === '+') openPlus(); else { const same = tabOf(cur()) === b.dataset.k; if (same && SEG[b.dataset.k]) last[b.dataset.k] = null; go(b.dataset.k); } };
  const av = document.createElement('button'); av.type = 'button'; av.id = 'kav'; av.setAttribute('aria-label', 'Réglages'); av.onclick = () => go('settings');
  $('#view').before(bars); $('header.top .hr').append(av);
  $('#status').addEventListener('click', () => { if (on()) ctx.toast($('#status').textContent); });
  wide.addEventListener('change', () => { if (on() && !$('#sheet').open) ctx.render(); });

  // ---------- Glisser pour changer de page (deux affichages, tactile et pavé tactile) ----------
  const sens = () => { const v = mem[SW] || get(SW, get('overclock-glisser', '') === 'non' ? 'non' : 'gauche'); return v === 'droite' || v === 'non' ? v : 'gauche'; }; // par défaut : doigt vers la gauche = page suivante
  const calm = window.matchMedia('(prefers-reduced-motion:reduce)');
  // Page voisine dans l'ordre du menu affiché ; pas de boucle aux extrémités, rien depuis les Réglages du Cadran
  function near(step) {
    const list = on() ? ['home', 'tmois', 'tpaie', 'tpap'] : [...document.querySelectorAll('nav button[data-v]')].map(b => b.dataset.v);
    const i = list.indexOf(on() ? tabOf(cur()) : ui.view), k = i < 0 ? null : list[i + step];
    return k ? () => { if (on()) go(k); else { const b = $('nav button[data-v="' + k + '"]'); b.click(); b.scrollIntoView({ block: 'nearest', inline: 'center' }); } } : null;
  }
  // Zones où le geste sert déjà à autre chose : champs, signature, listes et tableaux qui défilent sur le côté
  function busy(el) {
    if (sens() === 'non' || document.body.classList.contains('locked') || $('dialog[open]')) return true;
    for (const v = $('#view'); el && el !== v; el = el.parentElement) {
      if (/^(INPUT|SELECT|TEXTAREA|CANVAS)$/.test(el.tagName)) return true;
      if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    }
    return false;
  }
  function turn(dx) { // dx > 0 : le doigt va vers la droite
    const f = near((dx > 0) === (sens() === 'droite') ? 1 : -1), v = $('#view'); if (!f) return false;
    v.style.transform = ''; f();
    if (!calm.matches && v.animate) v.animate([{ transform: 'translateX(' + (dx > 0 ? -48 : 48) + 'px)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' });
    return true;
  }
  (() => {
    const v = $('#view'); let g = null;
    const back = () => { if (v.style.transform) { const f = v.style.transform; v.style.transform = ''; if (!calm.matches && v.animate) v.animate([{ transform: f }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); } g = null; };
    v.addEventListener('touchstart', ev => {
      if (g) back();
      const t = ev.touches[0]; // si le téléphone garde un bord pour son geste « retour », il envoie touchcancel : rien ne change
      if (ev.touches.length !== 1 || busy(ev.target)) return;
      g = { x: t.clientX, y: t.clientY, at: ev.timeStamp, dx: 0, lock: false };
    }, { passive: true });
    v.addEventListener('touchmove', ev => {
      if (!g) return; if (ev.touches.length !== 1) return back();
      const t = ev.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y; g.dx = dx;
      if (!g.lock) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (Math.abs(dx) < Math.abs(dy) * 1.5) { g = null; return; } g.lock = true; }
      if (ev.cancelable) ev.preventDefault();
      if (!calm.matches) v.style.transform = 'translateX(' + (dx * (near((dx > 0) === (sens() === 'droite') ? 1 : -1) ? .45 : .12)).toFixed(1) + 'px)';
    }, { passive: false });
    v.addEventListener('touchend', ev => {
      if (!g) return; const { dx, at, lock } = g, vit = Math.abs(dx) / Math.max(1, ev.timeStamp - at);
      if (lock && (Math.abs(dx) > 80 || (Math.abs(dx) > 40 && vit > .4)) && turn(dx)) { g = null; return; }
      back();
    });
    v.addEventListener('touchcancel', back);
    // Pavé tactile d'ordinateur : même sens que les doigts, un seul changement par geste
    let sum = 0, last2 = 0, done = false;
    v.addEventListener('wheel', ev => {
      if (ev.ctrlKey || ev.shiftKey || Math.abs(ev.deltaX) < Math.abs(ev.deltaY) * 1.5 || busy(ev.target)) return;
      ev.preventDefault(); const n = ev.timeStamp; if (n - last2 > 250) { sum = 0; done = false; } last2 = n;
      if (done) return; sum += ev.deltaX; if (Math.abs(sum) > 120) { done = true; turn(-sum); }
    }, { passive: false });
  })();

  // ---------- Branchement ----------
  const DI = dialInfo();
  const VIEWS = {
    home: vJour, cal: () => seg(SEG.tmois) + calBody(), temps: () => seg(SEG.tmois) + ctx.vTemps(), list: () => seg(SEG.tmois) + ctx.vList(), cg: () => seg(SEG.tmois) + vConges(),
    mois: () => seg(SEG.tpaie) + vPaie(), stats: () => seg(SEG.tpaie) + ctx.vStats(), global: () => seg(SEG.tpaie) + ctx.vGlobal(),
    frais: () => (ui.ndfOpen && S.ndf[ui.ndfOpen] ? '' : seg(SEG.tpap)) + ctx.vFrais(), docs: () => seg(SEG.tpap) + ctx.vDocs(), settings: vReglages
  };
  function view() {
    document.body.classList.toggle('cad', on()); document.body.classList.toggle('khaut', on() && bar() === 'haut');
    const h1 = $('header.top h1');
    if (!on()) { if (h1.dataset.k) { h1.textContent = 'Overclock'; delete h1.dataset.k; } if (ui.view === 'cg') ui.view = 'recap'; return null; }
    const k = cur(), tab = tabOf(k); if (SEG[tab]) last[tab] = k;
    const td = L.todayISO(), title = tab === 'home' ? (wide.matches || L.LANG !== 'en' ? longDay(td) : longDay(td).replace(/^(\S{3})\S*/, '$1')) : T({ tmois: 'Mois', tpaie: 'Paie', tpap: 'Papiers', settings: 'Réglages' }[tab]);
    if (h1.textContent !== title) h1.textContent = title; h1.dataset.k = '1';
    bars.querySelectorAll('button').forEach(b => { const o = b.dataset.k === tab; b.classList.toggle('on', o); if (o) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const c = cfg(), ini = ((c.prenom || '').trim().charAt(0) + (c.nom || '').trim().charAt(0)).toUpperCase(); av.textContent = ini || '⚙'; av.classList.toggle('on', tab === 'settings');
    if (tab === 'home') Promise.resolve().then(DI.keep);
    const v = $('#view'); v.dataset.k = k; v.className = tab === 'home' && wide.matches ? 'kwidemain' : '';
    return VIEWS[k] || vJour;
  }
  function action(a, k) {
    if (a === 'kaff') { put(KEY, k); put(SEEN, '1'); mem[KEY] = k; ui.setTab = 'appli'; ctx.render(); $('#view').scrollTop = 0; ctx.toast(T(k === 'classique' ? 'Ancien affichage : Réglages pour revenir au nouveau' : 'Nouvel affichage activé')); return true; }
    if (a === 'kbarre') { put(BAR, k); mem[BAR] = k; ctx.render(); return true; }
    if (a === 'kglisse') { put(SW, k); mem[SW] = k; ctx.render(); return true; }
    if (a === 'kseen') { put(SEEN, '1'); mem[SEEN] = '1'; ctx.render(); return true; }
    if (a === 'kgo') { go(k); return true; }
    if (a === 'kheures') { ui.month = k; go('temps'); return true; }
    if (a === 'kday') { ui.calDay = k; ctx.render(); return true; }
    if (a === 'kadd') { add(k); return true; }
    if (a === 'kset') { ui.setTab = k; ctx.render(); $('#view').scrollTop = 0; return true; }
    if (a === 'kall') { ui.cgAll = true; ctx.render(); return true; }
    return false;
  }
  return { on, view, action, affCard, parse };
};
