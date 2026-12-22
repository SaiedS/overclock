// Overclock — service worker : l'appli fonctionne hors ligne une fois installée.
// Ne met en cache que les fichiers de l'appli (jamais /api/ ni les données, qui restent dans le navigateur).
const CACHE = 'overclock-v5';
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
