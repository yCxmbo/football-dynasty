/* Football Dynasty service worker: makes the game work offline once loaded.
   The page itself (index.html) is fetched fresh when online; hashed assets are cache-first. A new version installs
   alongside and waits: the page shows "A new version is ready" and asks it to take over (SKIP_WAITING) when you
   reload, so an open game never switches files under you. The very first install takes over at once. */
const VERSION = 'fd-__BUILD__';
const BASE = new URL(self.registration.scope).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    let files = [];
    try { files = await (await fetch(BASE + 'sw-manifest.json', { cache: 'no-store' })).json(); } catch { /* offline install: cache what we can */ }
    // one by one: a single missing file must not stop everything else being cached
    await Promise.all([BASE, ...files.map((f) => BASE + f)].map((u) => cache.add(u).catch(() => console.warn('offline cache: could not fetch', u))));
    if (!self.registration.active) self.skipWaiting(); // first install; an update waits for the page to ask
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const page = req.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (page) {
      try { const res = await fetch(req); cache.put(BASE, res.clone()); return res; }
      catch { return (await cache.match(BASE)) || (await cache.match(req, { ignoreVary: true })) || Response.error(); }
    }
    const hit = await cache.match(req, { ignoreVary: true }); // module imports send an Origin header; some servers answer with Vary: Origin
    if (hit) return hit;
    try { const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res; }
    catch { return Response.error(); }
  })());
});
