// Public build assets and the static app shell only. No APIs, RSC payloads,
// private documents, invites or authenticated responses in shared caches.
const CACHE = "educlass-v3";
const LIMIT = 110;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (/^educlass-v\d+$/.test(key) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  ),
);

let pending = Promise.resolve();
function save(cache, request, response) {
  if (
    response.status !== 200 ||
    response.type !== "basic" ||
    response.redirected ||
    /private|no-store/i.test(response.headers.get("cache-control") || "")
  )
    return Promise.resolve();
  const copy = response.clone();
  pending = pending
    .then(async () => {
      await cache.put(request, copy);
      const keys = await cache.keys();
      for (const key of keys.slice(0, Math.max(0, keys.length - LIMIT))) await cache.delete(key);
    })
    .catch(() => {});
  return pending;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || req.headers.has("range")) return;
  const staticAsset =
    url.pathname.startsWith("/_next/static/") || (url.pathname === "/wasm/educlass_fast.wasm" && url.search === "?v=2");
  const page =
    req.mode === "navigate" && /^\/app(?:\/(?:library|tutor|practice|together))?$/.test(url.pathname) && !url.search;
  if (!staticAsset && !page) return;
  let saved;
  const reply = (async () => {
    const cache = await caches.open(CACHE).catch(() => null);
    if (!cache) return fetch(req);
    const hit = await cache.match(req);
    if (staticAsset && hit) return hit;
    try {
      const res = await fetch(req);
      saved = save(cache, req, res);
      return res;
    } catch (error) {
      const fallback = hit || (page && (await cache.match("/app")));
      if (fallback) return fallback;
      throw error;
    }
  })();
  event.respondWith(reply);
  event.waitUntil(
    reply.then(
      () => saved,
      () => {},
    ),
  );
});
