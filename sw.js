// Bujji Home service worker (v2.1): makes the app installable and lets it open offline.
// v2.1: new cache name so phones drop the old v2.0 files; same-origin shell only.
const CACHE = 'bujji-v2.3';   // v2.3
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const MQTT_LIB = 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    try { await c.add(new Request(MQTT_LIB, { mode: 'cors' })); } catch (err) { /* fetched later */ }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Network first so updates show at once; cached copy when offline.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const ours = url.origin === self.location.origin || req.url === MQTT_LIB;
  if (!ours) return;                      // fonts etc. go straight to the network
  e.respondWith(
    fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return r;
    }).catch(async () => (await caches.match(req)) ||
      (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
