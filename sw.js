const CACHE_NAME = 'assignment-builder-shell-v5';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './libs/prettier/standalone.js',
  './libs/clang-format/clang-format-web.js',
  './libs/clang-format/clang-format.js',
  './libs/clang-format/clang-format-binding.js',
  './libs/clang-format/clang-format.wasm',
  './libs/prettier/plugins/estree.js',
  './libs/prettier/plugins/babel.js',
  './libs/prettier/plugins/html.js',
  './libs/prettier/plugins/postcss.js',
  './libs/prettier/plugins/markdown.js',
  './libs/prettier/plugins/yaml.js',
  './libs/prettier/plugins/graphql.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('assignment-builder-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (_) {
        return (await caches.match(request)) || (await caches.match('./index.html'));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return new Response('Offline: this resource is not available in the app cache.', { status: 503, statusText: 'Offline' });
    }
  })());
});
