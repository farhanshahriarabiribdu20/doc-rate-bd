// Minimal, safe service worker: lets the app open offline with the last seen rates.
//  - pages & rate data: network first, cached copy as fallback (so prices are never stale when online)
//  - static assets: cache first (their file names change on every build)
//  - admin / feedback API calls are never cached
const CACHE = 'fosholnexa-v2'; // v2: drops caches that may hold an HTML page saved as a CSS/JS file

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.startsWith('fnapp-')).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') && url.pathname !== '/api/site-data') return;
  if (url.pathname.startsWith('/download/')) return; // the Android app file is never kept in the cache

  const networkFirst = async () => {
    try {
      const res = await fetch(req);
      if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
      return res;
    } catch {
      const hit = await caches.match(req);
      return hit || (req.mode === 'navigate' ? caches.match('/') : Response.error());
    }
  };

  // never keep a web page under a CSS/JS/picture address (that is what broke the styling after a deploy)
  const okType = (res) => !/text\/html/i.test(res.headers.get('content-type') || '');
  const cacheFirst = async () => {
    const hit = await caches.match(req);
    if (hit && okType(hit)) return hit;
    const res = await fetch(req);
    if (res.ok && okType(res)) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  };

  if (req.mode === 'navigate' || url.pathname === '/api/site-data') {
    event.respondWith(networkFirst());
  } else if (url.pathname.startsWith('/assets/') || /\.(png|jpg|svg|webmanifest)$/.test(url.pathname)) {
    event.respondWith(cacheFirst());
  }
});

// "new rate" notifications (Web Push): the server sends { title, body, url, tag }
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'ফসলনেক্সা', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag || 'fn-rate',
    renotify: true,
    lang: 'bn',
    data: { url: d.url || '/' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) { try { await c.navigate(target.href); } catch { /* the app stays open on its current page */ } }
        return;
      }
    }
    await self.clients.openWindow(target.href);
  })());
});
