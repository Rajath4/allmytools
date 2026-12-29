const SHELL_CACHE = 'amt-shell-v2';
const RUNTIME_CACHE = 'amt-runtime-v2';
const CORE_PRECACHE = ['/', '/pdf-tools', '/image-tools', '/offline-mode', '/privacy-architecture', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(CORE_PRECACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Immutable shell & WASM assets: cache-first
  // Note: Large ONNX weights (/models/*) are cached exclusively in OPFS with SHA-256 verification
  // by @allmytools/storage-opfs so we never double-store 118 MB models in CacheStorage + OPFS.
  if (
    url.pathname.startsWith('/_astro/') ||
    url.pathname.startsWith('/wasm/') ||
    url.pathname.startsWith('/ort/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/samples/') ||
    url.pathname === '/favicon.ico'
  ) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // HTML navigations: network-first with offline cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/')))
    );
  }
});
