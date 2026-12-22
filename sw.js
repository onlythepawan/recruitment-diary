const CACHE_NAME = "rd-swr-v15";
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

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_err) {
    payload = { body: event.data ? event.data.text() : "New recruitment update available." };
  }
  const title = payload.title || "Recruitment Diary";
  const options = {
    body: payload.body || "New recruitment update available.",
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag: payload.tag || "rd-update",
    renotify: Boolean(payload.renotify),
    data: { url: payload.url || "./" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification && event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
