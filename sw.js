// Service worker for xzworks — makes the site installable and lets it open offline.
// NETWORK-FIRST: online visitors always get the latest page and works-data.json; the
// cached copy is only used when the network fails. Paths are relative so it also works
// on the GitHub Pages mirror (/XZworks/). Bump CACHE when the pre-cached list changes.
// The local-only XZWorks Manager (admin.html + its own manifest) is left alone.
const CACHE = 'xzworks-v1';
const ASSETS = [
  './',
  './works-data.json',
  './manifest.json',
  './favicon.ico',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];
const SKIP = /\/(admin\.html|admin_icon\.svg|manifest\.webmanifest)$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // fonts, analytics, videos, R2: straight to the network
  if (SKIP.test(url.pathname)) return;               // local XZWorks Manager: never cached

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? './' : req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req.mode === 'navigate' ? './' : req)
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined))
      )
  );
});
