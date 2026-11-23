/* Protect Your Peace — service worker (v1).
   Minimal and safe: caches the app shell so the installed app opens
   instantly and works offline. Only same-origin GET requests are
   handled; ad scripts (AdSense) and all cross-origin requests are
   never intercepted or cached. */
const CACHE = 'pyp-v1';
const SHELL = [
  '/',
 '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/icon-180.png',
  '/about.html',
  '/privacy-policy.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // ads/analytics untouched
  const isShell = SHELL.includes(url.pathname);
  if (isShell) {
    // App shell: cache-first, refresh the cache in the background.
    event.respondWith(
      caches.match(event.request).then((hit) => {
        if (hit) return hit;
        return fetch(event.request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(event.request, copy));
          }
          return res;
        });
      })
    );
  } else {
    // Everything else: network first, cache only as an offline fallback.
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
  }
});
