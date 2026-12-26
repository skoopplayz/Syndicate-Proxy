// Syndicate Proxy service worker: Scramjet's controller router does the
// rewriting; Sapphire extension resources are served by its Scramjet fetch
// hook, so no separate extension router is imported here.
importScripts("/controller/controller.sw.js");

addEventListener("install", () => self.skipWaiting());
addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

addEventListener("fetch", (e) => {
  if ($scramjetController.shouldRoute(e)) {
    e.respondWith($scramjetController.route(e));
  }
});
