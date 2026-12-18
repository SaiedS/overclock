// Données de démonstration entièrement fictives, calculées par rapport à la date du jour.
// Elles servent de tutoriel : Réglages > Données > « Tout effacer » efface tout pour commencer avec ses propres données.
// Fully fictitious demo data, relative to today. Settings > Data > “Erase everything” clears it.
window.makeDemo = function (L) {
  const EN = L.LANG === 'en', me = EN ? 'Me' : 'Moi', X = (fr, en) => EN ? en : fr;
  const today = L.todayISO(), m0 = L.monthOf(today);
  const months = [-3, -2, -1, 0].map(n => L.addMonths(m0, n));
  const d = (m, day) => m + '-' + L.pad(day);
  const entries = {}, conges = {}, planning = {}, bulletins = {}, ndf = {};
  let n = 0; const id = p => p + 'demo' + (++n);
  const nature = EN ? ['Server updates', 'Database migration', 'Security audit preparation', 'New release deployment', 'Backups and restore tests', 'Technical documentation', 'VPN configuration', 'Monitoring and alerts']
    : ['Mise à jour des serveurs', 'Migration de base de données', 'Préparation d\'un audit sécurité', 'Déploiement d\'une nouvelle version', 'Sauvegardes et tests de restauration', 'Documentation technique', 'Configuration du VPN', 'Supervision et alertes'];
  const clients = EN ? ['Client A – hospital', 'E-commerce platform', 'North branch', 'Client B – logistics', 'City hall'] : ['Client A – hôpital', 'Plateforme e-commerce', 'Agence Nord', 'Client B – logistique', 'Mairie de Villeneuve'];
  const incidents = EN ? ['Website down, web service restarted', 'Disk full on a server, logs cleaned up', 'Expired certificate, renewed', 'Slowness reported, analysis: network issue at the client', 'Error 500 after an update, rolled back']
    : ['Site inaccessible, redémarrage du service web', 'Disque plein sur un serveur, nettoyage des journaux', 'Certificat expiré, renouvellement', 'Lenteurs signalées, analyse : problème réseau chez le client', 'Erreur 500 après une mise à jour, retour arrière'];
  const coll = ['Alex', 'Sam', 'Jordan'];
  months.forEach((m, mi) => {
    const last = +L.addDays(L.addMonths(m, 1) + '-01', -1).slice(8);
    // heures sup du soir
    [3, 6, 10, 14, 17, 21, 24].forEach((day, k) => {
      if (day > last) return; const date = d(m, day); if (date > today) return;
      const w = L.dow(date); if (w === 0 || w === 6) return;
      const start = ['18:00', '19:00', '20:30', '18:30'][k % 4], dur = [60, 120, 90, 180][(k + mi) % 4];
      const end = L.pad(Math.floor((L.toMin(start) + dur) / 60) % 24) + ':' + L.pad((L.toMin(start) + dur) % 60);
      entries[id('h')] = { type: 'hs', date, plages: [[start, end]], duree: Math.floor(dur / 60) * 60 || 60, desc: nature[(k + mi * 2) % nature.length], paie: m, source: 'demo' };
    });
    // interventions d'astreinte (dont un dimanche)
    [[7, '21:15', 35], [12, '07:40', 80], [19, '23:10', 50], [27, '14:05', 20]].forEach(([day, start, eff], k) => {
      if (day > last) return; const date = d(m, day); if (date > today) return;
      const end = L.pad(Math.floor((L.toMin(start) + eff) / 60) % 24) + ':' + L.pad((L.toMin(start) + eff) % 60);
      entries[id('a')] = { type: 'astreinte', date, plages: [[start, end]], effMin: eff, duree: Math.max(1, Math.ceil(eff / 60)) * 60, statut: 'Terminé', prio: ['Moyen', 'Haute', 'Bloquant', 'Basse'][k], client: clients[(k + mi) % clients.length], contact: '', tel: '', collegue: k % 2 ? coll[mi % 3] : '', collH: k % 2 ? '20min' : '', desc: incidents[(k + mi) % incidents.length], paie: m, source: 'demo' };
    });
    // planning d'astreinte : une semaine sur deux, du mardi au lundi
    let t = L.addDays(m + '-01', (9 - L.dow(m + '-01')) % 7);
    let r = mi;
    while (t.slice(0, 7) === m) { const holder = r % 2 === 0 ? me : coll[(r >> 1) % 3]; planning[id('p')] = { from: t, to: L.addDays(t, 6), holder, note: X('Semaine d\'astreinte', 'On-call week') }; t = L.addDays(t, 7); r++; }
  });
  // une semaine chargée (plus de 8 h sup) pour montrer la majoration à 50 %
  (() => { const m = months[2]; let t = L.addDays(m + '-08', (8 - L.dow(m + '-08')) % 7); // lundi
    [['19:00', '22:00'], ['18:30', '21:30'], ['19:00', '22:00'], ['18:00', '20:00']].forEach((pl, k) => { const date = L.addDays(t, k); if (date <= today) entries[id('h')] = { type: 'hs', date, plages: [pl], duree: L.plagesMin([pl]), desc: X('Mise en production d\'un nouveau service', 'Go-live of a new service'), paie: m, source: 'demo' }; }); })();
  // congés
  const cg = (from, to, kind, note, demi) => { conges[id('c')] = { from, to, kind, demi: demi || '', note: note || '' }; };
  cg(d(months[0], 9), d(months[0], 13), 'cp', X('Vacances', 'Holiday'));
  cg(d(months[1], 20), d(months[1], 20), 'special', X('Déménagement', 'Moving house'));
  cg(d(months[2], 6), d(months[2], 6), 'cp', '', 'aprem');
  const fut = L.addDays(today, 18); cg(fut, L.addDays(fut, 1), 'cp', X('Week-end prolongé', 'Long weekend'));
  // notes de frais
  ndf[id('n')] = { mois: months[2], date: d(months[2], 25), statut: 'remise', remise: d(months[2], 26), lignes: [
    { id: 'l1', cat: 'mission', date: d(months[2], 11), nature: X('Repas lors d\'une intervention chez un client', 'Meal during an on-site client intervention'), montant: 18.9, facture: null, papier: true },
    { id: 'l2', cat: 'autre', date: d(months[2], 15), nature: X('Abonnement logiciel', 'Software subscription'), montant: 12, facture: null, papier: true }] };
  ndf[id('n')] = { mois: m0, date: today, statut: 'brouillon', lignes: [
    { id: 'l3', cat: 'mission', date: d(m0, 1) <= today ? d(m0, 1) : today, nature: X('Titre de transport – déplacement client', 'Transport ticket – client trip'), montant: 8.6, facture: null, papier: false }] };
  const cfg = { convention: 'syntec', statut: 'cadre', salaires: [{ from: months[0] + '-01', brut: 38000 }], primeJour: 10, primeMult: 2, cpMois: 2.5, vendredi: 2, demiVendredi: 1, entree: months[0] + '-01', seuil25: 8, heuresMois: 151.67, signature: 'Camille', moi: me, cpDepart: 12, tauxCotis: 22, exoHS: 11.31, transport: 43.15, mutuelle: 15, pasTaux: 1.8, convention: 'syntec', nom: 'MARTIN', prenom: 'Camille', entreprise: X('Exemple SAS', 'Example Ltd'), remiseA: X('la comptabilité', 'accounting'), abos: [{ label: X('Abonnement logiciel', 'Software subscription'), cle: 'logiciel', jour: 15, montant: 12, actif: true }], demo: true };
  // pointage des derniers jours ouvrés (fictif)
  const pointage = {}; let pd = L.addDays(today, -1), np = 0;
  const pts = [['09:12', '12:20', '13:35', '18:05'], ['09:40', '12:05', '13:50', '18:30'], ['08:55', '12:30', '13:40', '19:10'], ['09:25', '12:10', '14:00', '17:55'], ['09:31', '12:15', '13:45', '18:20']];
  while (np < pts.length) { const w = L.dow(pd); if (w > 0 && w < 6 && !L.ferie(pd)) { const [a, b, c, e] = pts[np]; pointage[pd] = { ev: [{ k: 'in', t: a }, { k: 'pause', t: b }, { k: 'back', t: c }, { k: 'wc', t: '16:02' }, { k: 'back', t: '16:07' }, { k: 'out', t: e }] }; np++; } pd = L.addDays(pd, -1); }
  return { entries, conges, planning, bulletins, primes: {}, ndf, docs: {}, pointage, cfg };
};
