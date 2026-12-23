// Lux-Wash service worker.
// Makes the site installable and handles app updates. It does not cache pages or data,
// because customer and admin data must always be live from Firebase.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  // Pass every request straight through to the network.
  event.respondWith(fetch(event.request));
});
