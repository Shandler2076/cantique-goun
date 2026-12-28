/* Copie chiffrée du recueil gardée sur l'appareil pour l'usage sans Internet. */
const NOM = 'cantique-be01ba16c123', FICHIERS = ["./", "Andika-Bold.woff2", "Andika-Regular.woff2", "GentiumPlus-Bold.woff2", "GentiumPlus-Regular.woff2", "acces.json", "app.css", "app.js", "icone-180.png", "icone-512.png", "index.html", "manifest.webmanifest", "recueil.bin", "verrou.css", "verrou.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('cantique-') && n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NOM).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
