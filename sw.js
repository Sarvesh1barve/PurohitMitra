/* Bump RELEASE on every shell update. Never touch IndexedDB here. */
const RELEASE = '3.1.0-release';
const PREFIX = `purohit-mitra:${self.registration.scope}:`;
const CACHE = PREFIX + RELEASE;
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './data.js',
  './domain.js',
  './ui.js',
  './editors.js',
  './backup.js',
  './i18n.js',
  './translations-en.js',
  './manifest.json',
  './brand.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable.png',
];
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS))),
);
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => (k.startsWith(PREFIX) && k !== CACHE) || k === 'purohit-mitra-v2')
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(event.request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        return await fetch(event.request);
      } catch (error) {
        if (event.request.mode === 'navigate') return await cache.match('./index.html');
        throw error;
      }
    })(),
  );
});
