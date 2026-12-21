/* EUnetHorse Digital Tools — offline support (service worker)
   Upload this file next to index.html in EACH app repository (eunethorse.github.io/<App>/sw.js).
   After the first visit with internet, the app and its libraries/fonts work without connection.
   Strategy: the app page itself = network first (always the latest version when online),
   libraries/fonts from CDNs = cache first (they are versioned and never change). */
const CACHE = 'eh-tools-v1-' + self.registration.scope;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('eh-tools-') && k.endsWith(self.registration.scope) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.protocol.startsWith('http')) return;
  const sameOrigin = url.origin === self.location.origin;

  if (req.mode === 'navigate' || sameOrigin) {
    // network first, fall back to cache when offline
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
        return res;
      } catch (err) {
        const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' });
        return hit || caches.match(self.registration.scope) || Response.error();
      }
    })());
  } else {
    // cache first for CDN libraries and fonts
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
      return res;
    })());
  }
});
