/* Round 9 Games: Material 3 page polish, improved search field and source chips. */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function ce(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.88a1 1 0 0 0 0-1.41Z" fill="currentColor"/></svg>';
  try {
    if (!document.getElementById("synd-r9games-css")) {
      var hd = document.head || document.documentElement;
      ["m3x-r9games.css", "m3x-r9games2.css"].forEach(function (f, i) {
        var lk = document.createElement("link"); if (!i) lk.id = "synd-r9games-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/" + f; hd.appendChild(lk);
      });
    }
  } catch (e) {}

  function clearSearch(sx, root, G) {
    var qEl = sx.querySelector(".sxg-q"); if (!qEl) return;
    if (qEl.value) { qEl.value = ""; G.st.q = ""; G.st.shown = G.BATCH; G.render(root); }
    if (G.st.src !== "all") { G.st.src = "all"; G.st.shown = G.BATCH; G.render(root); }
    sync(sx, root, G); qEl.focus();
  }
  function build(sx, root, G) {
    sx.__r9 = 1;
    var head = sx.querySelector(".sxg-head"), h1 = sx.querySelector(".sxg-head h1");
    if (h1 && !sx.querySelector(".r9-ht")) {
      var ht = ce("div", "r9-ht");
      h1.parentNode.insertBefore(ht, h1); ht.appendChild(h1);
      ht.appendChild(ce("span", "r9-sub", "Pick a game and play in the cloud"));
    }
    var search = sx.querySelector(".sxg-search"), qEl = sx.querySelector(".sxg-q");
    if (search && qEl && !sx.querySelector(".r9-clear")) {
      var clr = ce("button", "r9-clear", X);
      clr.type = "button"; clr.setAttribute("aria-label", "Clear search"); clr.title = "Clear search";
      clr.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); clearSearch(sx, root, G); });
      search.appendChild(clr);
      var kb = ce("kbd", "r9-kbd", "/"); kb.setAttribute("aria-hidden", "true"); kb.title = "Press / to search";
      search.appendChild(kb);
      qEl.setAttribute("placeholder", "Search games");
      qEl.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && qEl.value) { ev.preventDefault(); ev.stopPropagation(); clearSearch(sx, root, G); }
      });
    }
    var body = sx.querySelector(".sxg-body");
    if (body && !sx.querySelector(".r9-bar")) {
      var bar = ce("div", "r9-bar");
      var chips = ce("div", "r9-chips"); chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Game sources");
      G.SRCS.forEach(function (s) {
        var b = ce("button", "r9-chip"); b.type = "button"; b.setAttribute("data-r9-src", s[0]); b.setAttribute("aria-pressed", "false");
        b.innerHTML = '<span class="r9-chip-t">' + G.esc(s[1]) + '</span><span class="r9-chip-n"></span>';
        b.addEventListener("click", function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (G.st.src === s[0]) return;
          G.st.src = s[0]; G.st.shown = G.BATCH; G.render(root);
          var openWrap = sx.querySelector(".sxg-srcwrap.open"); if (openWrap) openWrap.classList.remove("open");
          sync(sx, root, G);
        });
        chips.appendChild(b);
      });
      bar.appendChild(chips);
      bar.appendChild(ce("div", "r9-meta"));
      var firstSec = body.querySelector(".sxg-sec"); if (firstSec) body.insertBefore(bar, firstSec); else body.appendChild(bar);
    }
    var emp = sx.querySelector(".sxg-empty");
    if (emp && !emp.querySelector(".r9-clearq")) {
      emp.innerHTML = '<span class="r9-et">No games match your search.</span><button type="button" class="r9-clearq">Clear search</button>';
      emp.querySelector(".r9-clearq").addEventListener("click", function () { clearSearch(sx, root, G); });
    }
    if (head) head.classList.add("r9-head");
    sync(sx, root, G);
  }
  function sync(sx, root, G) {
    if (!sx || !G) return;
    var qEl = sx.querySelector(".sxg-q"), search = sx.querySelector(".sxg-search");
    if (qEl && search) search.classList.toggle("r9-hasq", !!qEl.value);
    var s0 = (G.st && G.st.q) || ""; sx.classList.toggle("r9-query", !!s0);
    var loaded = !!G.loaded, games = G.games || [], counts = { all: games.length };
    for (var i = 0; i < games.length; i++) counts[games[i].src] = (counts[games[i].src] || 0) + 1;
    qa(".r9-chip", sx).forEach(function (b) {
      var src = b.getAttribute("data-r9-src"), on = src === G.st.src;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      var n = b.querySelector(".r9-chip-n"); if (n) n.textContent = loaded ? String(counts[src] || 0) : "";
    });
    var s = G.st.q || "", meta = sx.querySelector(".r9-meta");
    if (meta) {
      if (!loaded) meta.textContent = "Loading games…";
      else { var n2 = G.filtered().length; meta.textContent = s ? (n2 + (n2 === 1 ? " result" : " results") + ' for "' + s + '"') : (games.length + (games.length === 1 ? " game" : " games") + " ready to play"); }
    }
    var btn = sx.querySelector(".r9-clearq");
    if (btn) btn.textContent = s ? "Clear search" : "Show all sources";
  }
  function tick() {
    try {
      var bar = document.getElementById("urlbar"); var u = bar ? (bar.value || "").trim() : "";
      if (u !== "syndicate://games" && u !== "syndicate://games/") return;
      var panes = document.querySelectorAll("#viewport .pane.active .page"); if (!panes.length) return;
      var page = panes[panes.length - 1];
      var sx = page.querySelector(".r8-g .sxg"); if (!sx) return;
      var G = window.__r6games; if (!G) return;
      if (!sx.__r9) build(sx, page.querySelector(".zgames") || sx.parentNode, G);
      sync(sx, page.querySelector(".zgames") || sx.parentNode, G);
    } catch (e) {}
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "/" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = ev.target, tag = (t && t.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || (t && t.isContentEditable)) return;
    var bar = document.getElementById("urlbar"); if (bar && (bar.value || "").trim() !== "syndicate://games") return;
    var qEl = document.querySelector("#viewport .pane.active .r8-g .sxg-q"); if (!qEl) return;
    ev.preventDefault(); ev.stopPropagation(); qEl.focus(); qEl.select();
  }, true);
  setInterval(tick, 160);
  setTimeout(tick, 80);
})();
