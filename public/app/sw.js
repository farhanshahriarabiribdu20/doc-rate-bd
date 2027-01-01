// FosholNexa farmer app (/app only). Network first so updates arrive; cached copy opens it offline.
// Rate pictures already seen are kept on the phone; the app keeps the picture list itself.
const CACHE = 'fnapp-2a06a1bb';
const PICS = 'fnapp-pics';
const PICS_KEEP = 30;
const SHELL = ['/app', '/app/tools.html', '/app/manifest.webmanifest', '/app/icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fnapp-') && k !== CACHE && k !== PICS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // rate pictures never change under the same address: download once, then serve from the phone (saves data and the free storage quota)
  if (/\/gallery\/img[^/]*$/.test(url.pathname)) {
    if (e.request.mode !== 'cors') return;
    e.respondWith((async () => {
      const cache = await caches.open(PICS);
      const hit = await cache.match(e.request.url);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) {
        await cache.put(e.request.url, res.clone());
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, Math.max(0, keys.length - PICS_KEEP)).map((k) => cache.delete(k)));
      }
      return res;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  const isPage = e.request.mode === 'navigate' && /^\/app(\/|\/index\.html)?$/.test(url.pathname);
  if (!isPage && !SHELL.includes(url.pathname)) return;
  const key = isPage ? '/app' : url.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) await cache.put(key, res.clone());
      return res;
    } catch { return (await cache.match(key)) || Response.error(); }
  })());
});
// chat notifications (Web Push): title, body, url and tag; a tap opens the chat screen inside /app
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    // the chat is already on the screen: a notification would only repeat it
    // (not on an iPhone: Apple takes the permission away from an app that gets a push without showing it)
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Safari/.test(navigator.userAgent) && !/Chrom|Android|Edg/.test(navigator.userAgent));
    if (!apple && /^fn-chat/.test(d.tag || '') && (await self.clients.matchAll({ type: 'window' })).some((c) => c.visibilityState === 'visible')) return;
    await self.registration.showNotification(d.title || 'FosholNexa', { body: d.body || '', icon: '/app/icon-192.png', badge: '/app/icon-192.png', tag: d.tag || 'fn-chat', renotify: true, lang: 'bn', data: { url: d.url || '/app' } });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || '/app', self.location.origin);
  // rate notifications carry the website's address: open the app's own rate screen
  const tab = target.pathname === '/' && /^(doc|ready)$/.exec(target.searchParams.get('tab') || '');
  if (tab) { target.pathname = '/app'; target.search = ''; target.hash = `rates-${tab[1]}`; }
  if (target.origin !== self.location.origin || !target.pathname.startsWith('/app')) return;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).pathname.startsWith('/app') && 'focus' in c) { await c.focus(); if ('navigate' in c) { try { await c.navigate(target.href); } catch { } } return; }
    }
    await self.clients.openWindow(target.href);
  })());
});
