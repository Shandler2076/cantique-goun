/* Copie chiffrée du recueil gardée sur l'appareil pour l'usage sans Internet. */
const NOM = 'yoruba-cafe555e370b', FICHIERS = ["./", "Commissioner-Bold.woff2", "Commissioner-Regular.woff2", "Literata-Bold.woff2", "Literata-Regular.woff2", "acces.json", "app.css", "app.js", "icone-180.png", "icone-512.png", "index.html", "manifest.webmanifest", "recueil.bin", "verrou.css", "verrou.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('yoruba-') && n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NOM).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
