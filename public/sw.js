// Newest version first; the last copy of the app itself when there is no connection.
const C = 'streeteye-4', APP = ['/', '/app.js', '/home.js', '/style.css', '/fonts/fonts.css', '/vendor/leaflet.js', '/vendor/leaflet.css', '/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(APP))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !APP.includes(u.pathname) || u.search) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request))); });
