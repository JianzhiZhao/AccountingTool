// 小帳本 service worker.
// Caches only the app shell (HTML pages and hashed build assets) on this origin.
// Account data always comes straight from Supabase and is never cached here.
const VERSION = "v1";
const STATIC_CACHE = `static-${VERSION}`;
const PAGE_CACHE = `pages-${VERSION}`;
const STATIC_LIMIT = 200;
const PAGE_LIMIT = 20;
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set([STATIC_CACHE, PAGE_CACHE]);
    for (const name of await caches.keys()) if (!keep.has(name)) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Hashed, immutable build output: cache first.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Page loads: network first so deployments show up, with a cached fallback when
  // the network is slow or offline.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(event, request));
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    void trim(STATIC_CACHE, STATIC_LIMIT);
  }
  return response;
}

async function networkFirst(event, request) {
  const cache = await caches.open(PAGE_CACHE);
  const key = new URL(request.url);
  key.search = "";
  const network = fetch(request).then(async (response) => {
    if (response.ok && response.type === "basic" && !response.redirected) {
      await cache.put(key.href, response.clone());
      void trim(PAGE_CACHE, PAGE_LIMIT);
    }
    return response;
  });
  event.waitUntil(network.catch(() => undefined));

  const cached = await cache.match(key.href);
  if (!cached) return network;
  const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_TIMEOUT_MS));
  return Promise.race([network.catch(() => cached), timeout]);
}

async function trim(cacheName, limit) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const request of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(request);
}
