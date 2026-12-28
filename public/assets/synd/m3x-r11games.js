/* Round 11 Games: reliable search. Token matching, accent folding, IME safe,
   source kept on clear, case preserved in the box, and a live total count. */
(function () {
  "use strict";
  var R = window.__r10G, G = R && R.G;
  if (!G) return;
  var st = G.st;
  if (typeof st.raw !== "string") st.raw = "";

  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function tokens() { return norm(st.raw || st.q).split(" ").filter(Boolean); }

  // Every word must match the game name. Phrase and prefix hits come first,
  // then games with cover art, then catalog order.
  G.filtered = function () {
    var tks = tokens(), out = [], i, j, g;
    for (i = 0; i < G.games.length; i++) {
      g = G.games[i];
      if (st.src !== "all" && g.src !== st.src) continue;
      if (tks.length) {
        var hay = norm(g.name), ok = true;
        for (j = 0; j < tks.length; j++) if (hay.indexOf(tks[j]) < 0) { ok = false; break; }
        if (!ok) continue;
        g.__s = (hay.indexOf(tks.join(" ")) >= 0 ? 0 : 2) + (hay.indexOf(tks[0]) === 0 ? 0 : 1);
      }
      out.push(g);
    }
    out.sort(function (a, b) {
      if (tks.length) { var d = (a.__s || 0) - (b.__s || 0); if (d) return d; }
      return (b.img ? 1 : 0) - (a.img ? 1 : 0);
    });
    return out;
  };

  // Keep the exact typed text (spaces, case, accents) and do not search on
  // half-composed IME text. compositionend replays a normal input event.
  document.addEventListener("input", function (ev) {
    var el = ev.target;
    if (!el || !el.classList || !el.classList.contains("sxg-q")) return;
    st.raw = el.value;
    if (ev.isComposing) ev.stopImmediatePropagation();
  }, true);
  document.addEventListener("compositionend", function (ev) {
    var el = ev.target;
    if (!el || !el.classList || !el.classList.contains("sxg-q")) return;
    st.raw = el.value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, true);

  // "Show all sources" in the empty state resets the source when there is no query.
  document.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest(".r8-g .sxg-empty .r9-clearq") : null;
    if (!b || st.q) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    st.src = "all"; st.shown = G.BATCH;
    var root = b.closest(".zgames");
    if (root) { G.render(root); if (R.sync) R.sync(root.__sxg, root); }
  }, true);

  var orig = G.render;
  G.render = function (root) {
    var sx = root && root.__sxg, qEl = sx && sx.querySelector(".sxg-q");
    if (qEl && qEl.type !== "text") {
      qEl.type = "text";
      qEl.setAttribute("role", "searchbox");
      qEl.setAttribute("enterkeyhint", "search");
      qEl.setAttribute("autocomplete", "off");
      qEl.setAttribute("spellcheck", "false");
    }
    if (!st.q) st.raw = "";
    if (qEl && document.activeElement !== qEl) {
      var pre = st.q ? (st.raw || st.q) : "";
      if (qEl.value !== pre) qEl.value = pre;
    }
    orig.call(G, root);
    if (!sx) return;
    qEl = sx.querySelector(".sxg-q");
    if (qEl) {
      var ph = G.loaded ? "Search " + (G.games.length || 0).toLocaleString() + " games" : "Search games";
      if (qEl.placeholder !== ph) qEl.placeholder = ph;
      if (document.activeElement !== qEl) {
        var want = st.q ? (st.raw || st.q) : "";
        if (qEl.value !== want) qEl.value = want;
      }
    }
    var btn = sx.querySelector(".r9-clearq");
    if (btn) {
      var bt = st.q ? "Clear search" : "Show all sources";
      if (btn.textContent !== bt) btn.textContent = bt;
    }
  };
})();
