/* Round 8 Games: drop games without a working icon and use the new cover tile layout */
(function () {
  "use strict";
  try {
    if (!document.getElementById("synd-r8games-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r8games-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r8games.css";
      (document.head || document.documentElement).appendChild(lk);
      var lk2 = document.createElement("link"); lk2.rel = "stylesheet"; lk2.href = "/assets/synd/m3x-r8games2.css";
      (document.head || document.documentElement).appendChild(lk2);
    }
  } catch (e) {}
  function hook(card) {
    var img = card.querySelector("img");
    if (!img || !img.getAttribute("src")) { card.classList.add("sxg-noimg"); return; }
    if (img.__r8h) return;
    img.__r8h = 1;
    function ok() { if (img.naturalWidth > 0) { card.classList.remove("sxg-imgwait"); card.classList.add("sxg-ok"); } else card.classList.add("sxg-noimg"); }
    function bad() { card.classList.add("sxg-noimg"); }
    img.addEventListener("load", ok);
    img.addEventListener("error", bad);
    if (img.complete) { if (img.naturalWidth > 0) ok(); else bad(); }
  }
  function prune(root) {
    var sx = root.querySelector(".sxg"); if (!sx) return;
    var G = window.__r6games;
    if (G && G.loaded && !G.__r8f) {
      G.__r8f = 1;
      var before = G.games.length;
      G.games = G.games.filter(function (g) { return g.img; });
      if (G.games.length !== before && root.__sxg) {
        try { G.render(root); } catch (e) {}
      }
      var qEl = sx.querySelector(".sxg-q"); if (qEl) qEl.placeholder = "Search " + G.games.length.toLocaleString() + " games";
    }
    var grids = sx.querySelectorAll(".sxg-grid");
    for (var gi = 0; gi < grids.length; gi++) {
      var tiles = grids[gi].querySelectorAll(".sxg-tile");
      for (var i = 0; i < tiles.length; i++) {
        var c = tiles[i];
        if (c.__r8gone) continue;
        hook(c);
        if (c.classList.contains("sxg-noimg")) { c.__r8gone = 1; c.remove(); }
      }
    }
    var all = sx.querySelector(".sxg-allgrid");
    var lb = sx.querySelector(".sxg-alllb");
    if (all && lb) {
      var n = all.querySelectorAll(".sxg-tile").length;
      if (all.getAttribute("data-loading")) n = 0;
      var src = sx.querySelector(".sxg-srcbtn span");
      var srcT = src ? src.textContent : "All sources";
      var text = n ? "All games \u00b7 " + srcT + " \u00b7 " + n + " games" : "All games \u00b7 " + srcT;
      if (lb.textContent !== text) lb.textContent = text;
    }
  }
  function tick() {
    try {
      var bar = document.getElementById("urlbar"); var u = bar ? (bar.value || "").trim() : "";
      if (u !== "syndicate://games" && u !== "syndicate://games/") return;
      var panes = document.querySelectorAll("#viewport .pane.active .page"); if (!panes.length) return;
      var page = panes[panes.length - 1];
      var root = page.querySelector(".zgames"); if (!root) return;
      if (!page.classList.contains("r8-gpage")) page.classList.add("r8-gpage");
      if (!root.classList.contains("r8-g")) root.classList.add("r8-g");
      prune(root);
    } catch (e) {}
  }
  setInterval(tick, 220);
  setTimeout(tick, 80);
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest(".r8-g .sxg-opt, .r8-g .sxg-more, .r8-g .sxg-tile")) setTimeout(tick, 100);
  }, true);
  document.addEventListener("scroll", function () { setTimeout(tick, 160); }, true);
  document.addEventListener("input", function (ev) { if (ev.target && ev.target.classList && ev.target.classList.contains("sxg-q")) setTimeout(tick, 260); }, true);
})();
