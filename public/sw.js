// minimal installability service worker: network-first passthrough, no cache
self.addEventListener("install", (e) => self.skipWaiting())
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()))
self.addEventListener("fetch", (e) => e.respondWith(fetch(e.request)))
