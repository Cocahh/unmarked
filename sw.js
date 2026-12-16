const V = 'unmarked-v17';
const MAP = 'unmarked-map-1';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'map/layer.js', 'map/worker.js', 'map/render.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png'];
const GEO = 'map/leonida.bin?v=1';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(async c => {
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    const m = await caches.open(MAP);
    if (!(await m.match(GEO))) await m.add(GEO).catch(() => {});
  }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== MAP).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && (u.pathname.includes('/tiles/') || u.pathname.endsWith('/leonida.bin'))) {
    e.respondWith(caches.open(u.pathname.includes('/tiles/') ? V : MAP).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
