/* Fa funzionare l'app anche senza internet.
   IMPORTANTE: a ogni modifica dei file aumentare VERSION, altrimenti
   chi ha già aperto l'app continua a vedere la versione precedente. */
const VERSION = 'imms-v2';
const FILES = [
  './', 'index.html', 'styles.css', 'art.js', 'games.js', 'app.js', 'manifest.webmanifest',
  'fonts/grandstander.woff2', 'fonts/andika-400.woff2', 'fonts/andika-700.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  // Solo le cache di questa app: lo stesso dominio può ospitare altri progetti
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('imms-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    caches.open(VERSION)
      .then(c => c.match(request.mode === 'navigate' ? 'index.html' : request, { ignoreSearch: true }))
      .then(hit => hit || fetch(request))
  );
});
