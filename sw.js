const CACHE_NAME = 'avakids-popup-shell-v20270102';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './in-sieu-toc.js',
  './LOGO.png',
  './LOGO.jpg',
  './js/core.js',
  './js/template-designer.js',
  './js/price-parser.js',
  './js/popup-studio.js',
  './js/admin-sync.js',
  './js/admin-deal-tracker.js',
  './js/admin-telegram-auth.js',
  './js/image-batch-matcher.js',
  './js/home-comms.js',
  './js/orders.js',
  './js/app-init.js',
  './js/public-catalog.js',
  './js/mobile-scanner.js',
  './js/bridges.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('barcode-avakids.json')) return; // Cached separately in IndexedDB

  const isStaticImage = /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);
  if (isStaticImage) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }

  // Network-first for HTML/CSS/JS so updates arrive immediately when online, with offline fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
