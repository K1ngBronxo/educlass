// Keeps the app opening on a poor connection. Pages come from the network first;
// hashed build files never change, so they come from the cache first.
const CACHE = "educlass-v2";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function save(req, res) {
  if (res.ok && res.type === "basic") {
    const copy = res.clone();
    const cache = await caches.open(CACHE);
    await cache.put(req, copy).catch(() => {});
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => save(req, res))));
    return;
  }
  event.respondWith(
    fetch(req)
      .then((res) => save(req, res))
      .catch(async () => (await caches.match(req)) || (req.mode === "navigate" && (await caches.match("/app"))) || Response.error()),
  );
});
