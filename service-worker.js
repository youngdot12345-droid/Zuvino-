const CACHE_NAME = "zunivo-offline-v1";
const APP_FILES = [
  "./games.html","./games.css","./games.js",
  "./car-racer.html","./car-racer.css","./car-racer.js",
  "./truck-driver.html","./truck-driver.css","./truck-driver.js",
  "./bike-racer.html","./bike-racer.css","./bike-racer.js",
  "./speed-run.html","./speed-run.css","./speed-run.js",
  "./brain-match.html","./quick-tap.html","./block-puzzle.html"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(async cache => {
    await Promise.all(APP_FILES.map(async path => {
      try { const response = await fetch(path, {cache:"reload"}); if (response.ok) await cache.put(path, response); } catch (_) {}
    }));
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("zunivo-offline-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cached = await caches.match(request, {ignoreSearch:true});
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      if (request.mode === "navigate") {
        return (await caches.match("./games.html")) || new Response("Zunivo is offline. Open the app once while connected to prepare offline games.", {status:503,headers:{"Content-Type":"text/plain"}});
      }
      return new Response("", {status:503});
    }
  })());
});