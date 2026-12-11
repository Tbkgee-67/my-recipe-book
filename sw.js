// My Recipe Book - production service worker
// Release marker: Meals section and section-specific category organization (2026-12-11).
// Bypass the browser HTTP cache when online so the first refresh gets the
// latest GitHub Pages files; retain a Cache API fallback for offline use.

const CACHE_PREFIX = "my-recipe-book-cache:";
const SCOPE_CACHE_PREFIX = CACHE_PREFIX + new URL(self.registration.scope).pathname;
const CACHE_NAME = SCOPE_CACHE_PREFIX + "refresh-v4-20261211-meals-categories";

self.addEventListener("install", () => {
  // Wait for the app's Update Now button before replacing the active worker.
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith(SCOPE_CACHE_PREFIX) && name !== CACHE_NAME)
        .map((name) => caches.delete(name))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      // Important: fetch(request) can still use the browser's own HTTP cache.
      // no-store forces an actual online check on the very first refresh.
      const networkRequest = new Request(request, { cache: "no-store" });
      const response = await fetch(networkRequest);
      if (response && response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;

      if (request.mode === "navigate") {
        const appPage = await cache.match(new URL("./index.html", self.registration.scope).href);
        if (appPage) return appPage;
      }
      throw error;
    }
  })());
});
