// Offline support: every game file is saved on the phone at the first launch, so the game also works without internet.
// When you upload a new version of the game, raise VERSION by one so phones pick up the new files.
const VERSION = 'el-v22';
const FILES = ["roofkit_v2.glb", "roofkit.js", "lang/fr.js", "lang/pt.js", "lang/de.js", "lang/es.js", "lang/ru.js", "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm", "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js", "three/examples/jsm/loaders/DRACOLoader.js", "three/build/three.module.min.js", "three/examples/jsm/utils/BufferGeometryUtils.js", "three/examples/jsm/shaders/OutputShader.js", "three/examples/jsm/shaders/LuminosityHighPassShader.js", "three/examples/jsm/shaders/CopyShader.js", "three/examples/jsm/postprocessing/UnrealBloomPass.js", "three/examples/jsm/postprocessing/ShaderPass.js", "three/examples/jsm/postprocessing/RenderPass.js", "three/examples/jsm/postprocessing/Pass.js", "three/examples/jsm/postprocessing/OutputPass.js", "three/examples/jsm/postprocessing/MaskPass.js", "three/examples/jsm/postprocessing/EffectComposer.js", "three/examples/jsm/loaders/GLTFLoader.js", "three/LICENSE", "plane_turbo.glb", "plane_racer.glb", "plane_jumbo.glb", "plane_jet.glb", "plane_cargo.glb", "train_v1.glb", "carrier_v1.glb", "landmarks_v1.glb", "people_v1.glb", "trees_v1.glb", "vehicles_v1.glb", "city_sunset_v1.glb", "plane_v1.glb", "plane_v2.glb", "intro.mp4", "life.js", "./", "audio.js", "career.js", "city.js", "gen.js", "i18n.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "landmarks.js", "manifest.webmanifest", "meta.js", "street.js", "title.js", "title/bg.jpg", "title/bg_en.jpg", "train.js", "vehicles.js"];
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
  if (remote && /googlesyndication|doubleclick|googleadservices|adtrafficquality|(^|\.)google\.com$/.test(url.hostname)) return;   // ads always go straight to the network
  e.respondWith(caches.match(req, { ignoreSearch: !remote }).then(hit => {
    if (hit) return hit;
    return fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error());
  }));
});
