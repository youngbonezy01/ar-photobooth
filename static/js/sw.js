const CACHE = 'teytals-v3';
const FILES = [
  "/",
  "/static/manifest.webmanifest",
  "/static/css/main.css",
  "/static/css/room.css",
  "/static/js/app.js",
  "/static/js/ar-effects.js",
  "/static/js/camera-stickers.js",
  "/static/js/camera.js",
  "/static/js/export.js",
  "/static/js/filters.js",
  "/static/js/fisheye.js",
  "/static/js/room.js",
  "/static/js/state.js",
  "/static/js/stickers.js",
  "/static/js/strip-designs.js",
  "/static/js/strip-preview.js",
  "/static/js/strip.js",
  "/static/images/hat.png",
  "/static/images/hearts.png",
  "/static/images/icon-192.png",
  "/static/images/icon-512.png",
  "/static/images/logo.png",
  "/static/images/noli.png",
  "/static/images/sunglasses.png",
  "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,500&family=Nunito:wght@400;600;700;800&display=swap",
  "https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.8.1/socket.io.min.js",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm/vision_wasm_internal.js",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm/vision_wasm_internal.wasm",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.js",
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.wasm",
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite"
];
const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'storage.googleapis.com',
  'fonts.googleapis.com', 'fonts.gstatic.com'];

// Only save real responses. For the home page, never save Render's loading screen.
function canSave(url, res) {
  if (!res.ok) return false;
  if (url.pathname === '/' && url.origin === location.origin) return res.headers.has('X-Teytals');
  return true;
}

async function save(request, res) {
  if (canSave(new URL(request.url || request, location.origin), res)) {
    const cache = await caches.open(CACHE);
    await cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(Promise.allSettled(FILES.map((f) => fetch(f, { cache: 'reload' }).then((res) => save(f, res)))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Big library and model files: use the saved copy first.
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(caches.match(req, { ignoreVary: true })
      .then((hit) => hit || fetch(req).then((res) => save(req, res))));
    return;
  }

  // Your own files: newest from the server, saved copy if offline or slow.
  if (url.origin !== location.origin || url.pathname.startsWith('/socket.io')) return;
  if (!(url.pathname === '/' || url.pathname.startsWith('/static/'))) return;

  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    // 'no-cache' = ask the server if the file changed instead of trusting the 1-hour browser copy
    const network = fetch(req, { cache: 'no-cache' }).then((res) => save(req, res));
    if (!hit) return network;
    const slow = new Promise((resolve) => setTimeout(() => resolve(hit), 4000));
    return Promise.race([network.then((res) => (res.ok ? res : hit)).catch(() => hit), slow]);
  })());
});