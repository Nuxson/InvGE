const CACHE = 'accounting-v1';
const FILES = [
  './', './index.html', './styles.css', './manifest.json',
  './js/utils.js', './js/db.js', './data/seed.js',
  './js/logger.js', './js/actions.js', './js/ui.js',
  './js/backup.js', './js/app.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});