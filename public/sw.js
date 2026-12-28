// Syndicate Proxy service worker: Ramjet's controller router does the
// rewriting; Sapphire extension resources are served by its Ramjet plugin
// fetch hook, so no separate extension router is imported here.
importScripts("/controller/controller.sw.js");

addEventListener("install", () => self.skipWaiting());
addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

addEventListener("fetch", (e) => {
  if ($ramjetController.shouldRoute(e)) {
    e.respondWith($ramjetController.route(e));
  }
});
