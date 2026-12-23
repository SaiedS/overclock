// Overclock — service worker : l'appli fonctionne hors ligne une fois installée.
// Ne met en cache que les fichiers de l'appli (jamais /api/ ni les données, qui restent dans le navigateur).
const CACHE = 'overclock-v11';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'src/styles.css', 'src/i18n.js', 'src/logic.js', 'src/demo.js', 'src/native.js', 'src/cadran.css', 'src/fonts/archivo.woff2', 'src/cadran.js', 'src/app.js', 'src/boot.js', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || u.pathname.includes('/download/')) return;
  // Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
  e.respondWith(fetch(r).then(res => {
    if (res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});

// ---------- Notifications (hébergement Cloudflare) ----------
// Le serveur n'envoie qu'un code ; les textes sont ici.
const TXT = {
  fr: { in: ['Pointer ton arrivée', 'Pointer maintenant'], pause: ['Pointer ta pause', 'Pointer maintenant'], back: ['Pointer ta reprise', 'Pointer maintenant'], out: ['Pointer ton départ', 'Pointer maintenant'], hs: ['Heures sup ou intervention d\'astreinte aujourd\'hui ?'], ast: ['Astreinte : c\'est toi aujourd\'hui'], bul: ['Importer ton bulletin de paie'], fin: ['Fin du mois : notes de frais et congés à saisir ?'], test: ['Les notifications fonctionnent 👍'], x: ['Tu as un rappel'] },
  en: { in: ['Clock in', 'Clock now'], pause: ['Clock your break', 'Clock now'], back: ['Clock back in', 'Clock now'], out: ['Clock out', 'Clock now'], hs: ['Any overtime or call-out today?'], ast: ['You are on call today'], bul: ['Import your payslip'], fin: ['End of month: any expenses or leave to log?'], test: ['Notifications are working 👍'], x: ['You have a reminder'] }
};
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (err) { }
  const T = TXT[d.l === 'en' ? 'en' : 'fr'], k = Object.prototype.hasOwnProperty.call(T, d.k) ? d.k : 'x', act = T[k][1];
  e.waitUntil(self.registration.showNotification('Overclock', { body: T[k][0], tag: 'oc-' + k, renotify: true, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { k }, actions: act ? [{ action: 'pt', title: act }] : [] }));
});
// Toucher la notification ouvre l'appli ; seul le bouton « Pointer maintenant » enregistre un pointage
self.addEventListener('notificationclick', e => {
  e.notification.close(); const k = (e.notification.data || {}).k, url = new URL(e.action === 'pt' && /^(in|pause|back|out)$/.test(k) ? './?pt=' + k : './', self.registration.scope).href, pt = url.includes('?');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    return c ? c.focus().then(w => pt ? (w || c).navigate(url) : w) : self.clients.openWindow(url);
  }));
});
