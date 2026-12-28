/* Round 8 Games page: remove games without a loaded icon and apply the new cover tile layout */
(function () {
  "use strict";
  try {
    if (!document.getElementById("synd-r8games-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r8games-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r8games.css";
      (document.head || document.documentElement).appendChild(lk);
    }
  } catch (e) {}
  var lastCount = "";
  function prune(grid) {
    var cards = grid.querySelectorAll(".gs-card");
    var removed = 0;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.__r8gone) continue;
      var img = c.querySelector(".gs-cover img");
      var bad = !img || !img.getAttribute("src") || !!c.querySelector(".gs-noimg");
      if (!bad && img && !img.__r8hook) {
        img.__r8hook = 1;
        img.addEventListener("error", function () { var card = this.closest ? this.closest(".gs-card") : null; if (card) card.classList.add("gs-noimg"); });
      }
      if (!bad && img && img.complete && img.naturalWidth === 0 && img.__r8err) bad = true;
      if (bad) { c.__r8gone = 1; c.remove(); removed++; }
    }
    var vis = grid.querySelectorAll(".gs-card").length;
    var count = grid.querySelector(".zapps-count");
    if (count) {
      var total = grid.querySelectorAll(".gs-card").length;
      var text = total + (total === 1 ? " game" : " games");
      if (count.textContent !== text) count.textContent = text;
    }
    return vis;
  }
  function tick() {
    try {
      var bar = document.getElementById("urlbar"); var u = bar ? (bar.value || "").trim() : "";
      if (u !== "syndicate://games" && u !== "syndicate://games/") return;
      var panes = document.querySelectorAll("#viewport .pane.active .page"); if (!panes.length) return;
      var page = panes[panes.length - 1];
      var grid = page.querySelector(".zgames");
      if (!grid) return;
      if (!page.classList.contains("r8-gpage")) page.classList.add("r8-gpage");
      if (!grid.classList.contains("r8-g")) grid.classList.add("r8-g");
      prune(grid);
    } catch (e) {}
  }
  setInterval(tick, 220);
  setTimeout(tick, 80);
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest(".r8-g [data-gs-src], .r8-g [data-gs-more], .r8-g .gs-card")) setTimeout(tick, 120);
  }, true);
  document.addEventListener("scroll", function () { setTimeout(tick, 170); }, true);
})();
