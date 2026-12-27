/* ===== Round 6b2: Games page DOM, events, continue playing tracking ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  var G = window.__r6games; if (!G) return;
  var esc = G.esc, st = G.st;
  function setMenu(sx, open) {
    var menu = sx.querySelector(".sxg-menu"), btn = sx.querySelector(".sxg-srcbtn"), wrap = sx.querySelector(".sxg-srcwrap");
    if (!menu) return;
    menu.hidden = !open; btn.setAttribute("aria-expanded", open ? "true" : "false"); wrap.classList.toggle("open", open);
  }
  function build(root) {
    root.classList.add("r6-g");
    var sx = document.createElement("div"); sx.className = "sxg";
    sx.id = "sxg-root";
    sx.innerHTML =
      '<div class="sxg-head"><span class="sxg-ic">' + G.I.pad + '</span><h1>Games</h1>' +
      '<div class="sxg-search">' + G.I.search + '<input class="sxg-q" type="search" placeholder="Search games" aria-label="Search games" autocomplete="off" spellcheck="false"></div>' +
      '<div class="sxg-srcwrap"><button type="button" class="sxg-srcbtn" aria-haspopup="listbox" aria-expanded="false"><span>All sources</span>' + G.I.chev + '</button>' +
      '<div class="sxg-menu" role="listbox" hidden>' + G.SRCS.map(function (s) {
        return '<button type="button" class="sxg-opt" role="option" data-src="' + s[0] + '"><span class="sxg-ck"></span><span>' + esc(s[1]) + '</span></button>';
      }).join("") + '</div></div></div>' +
      '<div class="sxg-body">' +
        '<section class="sxg-sec sxg-conts" hidden><div class="sxg-lb">Continue playing</div><div class="sxg-grid sxg-cgrid"></div></section>' +
        '<section class="sxg-sec"><div class="sxg-lb sxg-alllb">All games \u00b7 All sources</div><div class="sxg-grid sxg-allgrid"></div><div class="sxg-empty" hidden>No games match your search.</div><button type="button" class="sxg-more" hidden>Show more games</button></section>' +
      '</div>';
    root.appendChild(sx); root.__sxg = sx;
    var qEl = sx.querySelector(".sxg-q"), tmr = 0;
    qEl.addEventListener("input", function () {
      clearTimeout(tmr); tmr = setTimeout(function () { st.q = qEl.value.trim().toLowerCase(); st.shown = G.BATCH; G.render(root); }, 120);
    });
    var wrap = sx.querySelector(".sxg-srcwrap"), btn = sx.querySelector(".sxg-srcbtn"), menu = sx.querySelector(".sxg-menu");
    btn.addEventListener("click", function (ev) { ev.stopPropagation(); setMenu(sx, menu.hidden); });
    menu.addEventListener("click", function (ev) {
      var o = ev.target.closest ? ev.target.closest(".sxg-opt") : null; if (!o) return;
      ev.stopPropagation(); st.src = o.getAttribute("data-src"); st.shown = G.BATCH; setMenu(sx, false); G.render(root);
    });
    document.addEventListener("click", function (ev) { if (!wrap.contains(ev.target)) setMenu(sx, false); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") setMenu(sx, false); });
    sx.querySelector(".sxg-more").addEventListener("click", function () { st.shown += G.BATCH; G.render(root); });
    var sc = root, p = root.parentElement;
    while (p && p !== document.body) { var oy = getComputedStyle(p).overflowY; if (/(auto|scroll)/.test(oy)) { sc = p; break; } p = p.parentElement; }
    sc.addEventListener("scroll", function () {
      if (sc.scrollTop + sc.clientHeight < sc.scrollHeight - 700) return;
      var all = G.filtered();
      if (G.loaded && st.shown < all.length) { st.shown += G.BATCH; G.render(root); }
    }, { passive: true });
    G.render(root);
    G.load();
  }
  function remember() {
    if (!G.loaded) return;
    var pane = q("#viewport .pane.active"); if (!pane) return;
    var gpath = pane.getAttribute("data-gm") || "";
    if (!gpath || window.__r6LastGm === gpath) return;
    window.__r6LastGm = gpath;
    var g = null;
    for (var i = 0; i < G.games.length; i++) if (G.pathOf(G.games[i].url) === gpath) { g = G.games[i]; break; }
    if (!g) return;
    var a = G.cont().filter(function (x) { return G.pathOf(x.url) !== gpath; });
    a.unshift({ name: g.name, url: g.url, img: g.img });
    G.write(G.CONT_KEY, a.slice(0, 12));
  }
  function tick() {
    try {
      var root = q("#viewport .pane.active .zgames");
      if (root && !root.__sxg) build(root);
      if (root && root.__sxg && G.loaded && G.games.length) {
        var cj = JSON.stringify(G.cont());
        if (root.__sxg.getAttribute("data-cont") !== cj) G.render(root);
      }
      remember();
    } catch (e) {}
  }
  setInterval(tick, 350);
  setTimeout(tick, 250);
})();
