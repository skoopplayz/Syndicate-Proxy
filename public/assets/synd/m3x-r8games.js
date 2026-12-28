/* Round 11 Games: cover styles stay; failed or missing covers show a letter tile.
   Cards are never removed, so every search result stays visible and countable. */
(function () {
  "use strict";
  try {
    if (!document.getElementById("synd-r8games-css")) {
      var hd = document.head || document.documentElement;
      var a = document.createElement("link");
      a.id = "synd-r8games-css"; a.rel = "stylesheet"; a.href = "/assets/synd/m3x-r8games.css";
      hd.appendChild(a);
      var b = document.createElement("link");
      b.rel = "stylesheet"; b.href = "/assets/synd/m3x-r8games2.css";
      hd.appendChild(b);
    }
  } catch (e) {}
  function tick() {
    try {
      var panes = document.querySelectorAll("#viewport .pane.active .page");
      if (!panes.length) return;
      var page = panes[panes.length - 1], root = page.querySelector(".zgames");
      if (!root) return;
      if (!page.classList.contains("r8-gpage")) page.classList.add("r8-gpage");
      if (!root.classList.contains("r8-g")) root.classList.add("r8-g");
    } catch (e) {}
  }
  setInterval(tick, 220);
  setTimeout(tick, 80);
})();
