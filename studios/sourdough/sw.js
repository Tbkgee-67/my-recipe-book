// sourdough-studio-cache-v3-20261220 — offline cache and controlled app updates.
const CACHE_NAME = "sourdough-studio-cache-v5-20261230-recipe-pdf-tool";
self.addEventListener("install", () => {
  // The app's Update Now notice controls when the waiting worker activates.
});
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("sourdough-studio-cache-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(new Request(request, {cache:"no-store"}));
      if (response && response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") {
        const page = await cache.match(new URL("./index.html", self.registration.scope).href);
        if (page) return page;
      }
      throw error;
    }
  })());
});
