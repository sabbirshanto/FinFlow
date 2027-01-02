// Keeps FinFlow working without internet. Increase VERSION when you change any file other than index.html.
const VERSION = 'finflow-1';
const FILES = ['./', 'chart.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'font-latin-400.woff2', 'font-latin-600.woff2', 'font-bengali-400.woff2', 'font-bengali-600.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Only FinFlow's own caches: other sites on this github.io address share the same storage
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('finflow-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') {
    // Newest version when online, saved copy when offline or the connection is slow
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(async res => {
      if (res.ok) (await caches.open(VERSION)).put('./', res.clone());
      return res;
    });
    const saved = () => caches.match('./', { cacheName: VERSION });
    const slow = new Promise(done => setTimeout(done, 3000)).then(saved).then(r => r || fresh);
    e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
    e.waitUntil(fresh.catch(() => {}));
    return;
  }
  e.respondWith(caches.match(e.request, { cacheName: VERSION }).then(r => r || fetch(e.request)));
});
