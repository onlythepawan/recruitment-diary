const CACHE_NAME = "rd-swr-v4";
const STATIC_ASSETS = new Set([
  "/",
  "/index.html",
  "/styles.css",
  "/app.js",
  "/master-data.js",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon.svg"
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(["/", "/index.html", "/styles.css", "/app.js", "/master-data.js"])).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return;

  const isStaticAsset = STATIC_ASSETS.has(url.pathname) || req.mode === "navigate";
  if (!isStaticAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req.mode === "navigate" ? "/index.html" : req);
      const networkPromise = fetch(req).then((res) => {
        if (res && res.ok && res.type === "basic") {
          cache.put(req.mode === "navigate" ? "/index.html" : req, res.clone()).catch(() => {});
        }
        return res;
      }).catch(() => cached || new Response("", { status: 503 }));

      return cached || networkPromise;
    })
  );
});
