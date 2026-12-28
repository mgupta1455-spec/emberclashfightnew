/* EMBERCLASH service worker: makes the game installable and playable offline.
   Each file is cached on its own, so one missing file can never stop installation.
   Bump VERSION whenever you deploy changes so players get the new files. */
const VERSION = 'emberclash-v3.0.0';
const ASSETS = [
  '/', '/index.html', '/app.webmanifest', '/style.css', '/three.min.js',
  '/util.js', '/audio.js', '/input.js', '/characters.js', '/render.js', '/fx.js', '/stages.js',
  '/human3d.js', '/world3d.js', '/ai.js', '/fighter.js', '/finishers.js', '/game.js', '/ui.js', '/main.js',
  '/icon-192.png', '/icon-512.png', '/maskable-512.png', '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (always fresh when online), falling back to the cache when offline.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req.mode === 'navigate' ? '/index.html' : req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : undefined)))
  );
});
