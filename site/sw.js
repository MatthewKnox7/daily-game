// Borderlines service worker: network first, cache as an offline fallback.
// Bump VERSION when the list of core files changes.
const VERSION = 'borderlines-v4';
const CORE = [
  './',
  './index.html',
  './css/style.css',
  './js/main.js',
  './js/logic.js',
  './js/puzzles.js',
  './js/facts.js',
  './js/motion.js',
  './vendor/gsap.min.js',
  './vendor/lenis.min.js',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/map-fill.svg',
  './fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  './fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  './fonts/source-serif-4-latin-600-normal.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })
        .then((hit) => hit || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
