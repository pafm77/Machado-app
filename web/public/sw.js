// The production build injects immutable asset paths and a content-derived version.
const CACHE_PREFIX = 'machados-family-';
const CACHE_NAME = CACHE_PREFIX + '__BUILD_VERSION__';
const APP_SHELL = ['/', '/manifest.webmanifest', '/icons/favicon.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/machados-logo.jpg', .../* BUILD_ASSETS */ []];
const STATIC_PATHS = new Set(APP_SHELL.filter((path) => path !== '/'));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL.map((path) => new Request(path, { cache: 'reload' })))).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept authentication callbacks, API calls or external resources.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/__/') || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match('/')) ?? Response.error();
    }));
    return;
  }

  // Only serve the explicitly precached application shell and immutable build assets.
  if (!STATIC_PATHS.has(url.pathname) || url.search) return;
  event.respondWith(caches.open(CACHE_NAME).then(async (cache) => (await cache.match(request)) ?? fetch(request)));
});
