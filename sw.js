// Macht die App offline nutzbar. Mit Internet kommt immer die neueste Version,
// ohne Internet die zuletzt geladene. Einträge liegen NICHT hier, sondern in IndexedDB.
const CACHE = 'tagebuch-cache-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon-180.png', 'icons/icon-512.png',
  ...['app', 'ui', 'store', 'dates', 'stats', 'crash', 'did', 'window', 'meds', 'chart', 'report', 'pdf', 'backup', 'guide', 'demo'].map(n => `js/${n}.js`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('tagebuch-cache-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = () => cache.match(e.request, { ignoreSearch: true });
    try {
      const res = await fetch(e.request, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
      if (!res.ok) return (await cached()) || res;
      if (!new URL(e.request.url).search) await cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cached()) || Response.error();
    }
  })());
});
