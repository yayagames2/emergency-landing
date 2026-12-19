// Offline support: every game file is saved on the phone at the first launch, so the game also works without internet.
// When you upload a new version of the game, raise VERSION by one so phones pick up the new files.
const VERSION = 'el-v10';
const FILES = ["plane_racer.glb.txt", "plane_jumbo.glb.txt", "plane_turbo.glb.txt", "people_v1.glb.txt", "trees_v1.glb.txt", "life.js", "./", "audio.js", "career.js", "carrier_v1.glb.txt", "city.js", "city_sunset_v1.glb.txt", "gen.js", "i18n.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "landmarks.js", "landmarks_v1.glb.txt", "manifest.webmanifest", "meta.js", "plane_cargo.glb.txt", "plane_jet.glb.txt", "plane_v1.glb.txt", "plane_v2.glb.txt", "street.js", "title.js", "title/bg.jpg", "title/bg_en.jpg", "train.js", "train_v1.glb.txt", "vehicles.js", "vehicles_v1.glb.txt"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const remote = url.origin !== location.origin;   // three.js and fonts from their CDNs
  e.respondWith(caches.match(req, { ignoreSearch: !remote }).then(hit => {
    if (hit) return hit;
    return fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error());
  }));
});
