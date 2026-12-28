/* Round 10: Syndicate Games - cloud-style grid render, Syndicate tab name and logo. */
(function () {
  "use strict";
  var R = window.__r10G; if (!R || !R.G) return;
  var G = R.G, q = R.q, qa = R.qa, esc = R.esc, card = R.card, sync = R.sync, build = R.build, LOGO = R.LOGO, SK = R.SK;
  G.render = function (root) {
    var sx = root && root.__sxg; if (!sx) return;
    var st = G.st, loaded = G.loaded, games = G.games || [];
    var qEl = sx.querySelector(".sxg-q");
    if (qEl) {
      if (qEl.value !== st.q && document.activeElement !== qEl) qEl.value = st.q;
      if (qEl.placeholder !== "Search games") qEl.placeholder = "Search games";
    }
    var srcBtn = sx.querySelector(".sxg-srcbtn");
    if (srcBtn) { var sp = srcBtn.querySelector("span"); if (sp && sp.textContent !== G.srcLabel()) sp.textContent = G.srcLabel(); }
    var meta = sx.querySelector(".r9-meta"), cs = G.cont();
    sx.setAttribute("data-cont", JSON.stringify(cs));
    var cw = sx.querySelector(".sxg-conts"), cg = sx.querySelector(".sxg-cgrid");
    if (cw && cg) {
      var showC = cs.length > 0 && !st.q && st.src === "all";
      if (cw.hidden !== !showC) cw.hidden = !showC;
      var cj = showC ? JSON.stringify(cs.slice(0, 8)) : "";
      if (cg.__r10sig !== cj) {
        cg.__r10sig = cj; cg.innerHTML = "";
        if (showC) { var cf = document.createDocumentFragment(); cs.slice(0, 8).forEach(function (g, i) { cf.appendChild(card(g, "sxg-ctile", i)); }); cg.appendChild(cf); }
      }
    }
    var grid = sx.querySelector(".sxg-allgrid"), more = sx.querySelector(".sxg-more"), emp = sx.querySelector(".sxg-empty");
    if (!grid) return;
    var lb = sx.querySelector(".sxg-alllb"); if (lb && lb.textContent !== "All games") lb.textContent = "All games";
    if (!loaded) {
      if (more && !more.hidden) more.hidden = true;
      if (emp && !emp.hidden) emp.hidden = true;
      if (meta && meta.textContent !== "Loading games…") meta.textContent = "Loading games…";
      if (!grid.getAttribute("data-loading")) { grid.setAttribute("data-loading", "1"); grid.innerHTML = Array(12).fill(SK).join(""); grid.__r10key = ""; grid.__r10n = 0; }
      return;
    }
    if (grid.getAttribute("data-loading")) grid.removeAttribute("data-loading");
    var all = G.filtered(), list = all.slice(0, st.shown), key = st.src + "|" + st.q;
    if (grid.__r10key !== key || list.length < grid.__r10n) { grid.__r10key = key; grid.__r10n = 0; grid.innerHTML = ""; }
    if (list.length > grid.__r10n) {
      var start = grid.__r10n, frag = document.createDocumentFragment();
      for (var i = start; i < list.length; i++) frag.appendChild(card(list[i], "", i - start));
      grid.appendChild(frag); grid.__r10n = list.length;
    }
    sx.classList.toggle("r9-query", !!st.q);
    if (meta) {
      var mt = games.length ? (all.length.toLocaleString() + " of " + games.length.toLocaleString() + (games.length === 1 ? " game" : " games")) : "No games yet";
      if (meta.textContent !== mt) meta.textContent = mt;
    }
    if (emp) {
      var hideEmp = all.length > 0;
      if (emp.hidden !== hideEmp) emp.hidden = hideEmp;
      var btn = emp.querySelector(".r9-clearq"); if (btn) { var bt = st.q ? "Clear search" : "Show all sources"; if (btn.textContent !== bt) btn.textContent = bt; }
    }
    if (more) {
      var left = Math.max(0, all.length - st.shown), hideMore = left === 0;
      if (more.hidden !== hideMore) more.hidden = hideMore;
      if (left) { var mtt = "Show more games (" + left.toLocaleString() + " left)"; if (more.textContent !== mtt) more.textContent = mtt; }
    }
    sync(sx, root);
  };
  function brandTabs() {
    try {
      var panes = qa("#viewport .pane"), activeBranded = false;
      for (var i = 0; i < panes.length; i++) {
        var p = panes[i]; if (!p.querySelector(".zgames .sxg")) continue;
        var id = p.getAttribute("data-tab"); if (!id) continue;
        var tab = q('#tabs .tab[data-id="' + id + '"]'); if (!tab) continue;
        var tt = tab.querySelector(".title");
        if (tt && tt.textContent !== "Syndicate Games") tt.textContent = "Syndicate Games";
        if (tab.getAttribute("title") !== "Syndicate Games") tab.setAttribute("title", "Syndicate Games");
        var fav = tab.querySelector(".favicon");
        if (fav && !fav.querySelector(".r10-gfav")) { fav.innerHTML = '<span class="r6-syn r10-gfav">' + LOGO + '</span>'; fav.removeAttribute("data-syn-gray"); fav.classList.remove("r6-fb-on"); }
        if (p.classList.contains("active")) activeBranded = true;
      }
      if (activeBranded && document.title !== "Syndicate Games - Syndicate") document.title = "Syndicate Games - Syndicate";
    } catch (e) {}
  }
  function tick() {
    try {
      var panes = document.querySelectorAll("#viewport .pane.active .page"); if (!panes.length) return;
      var page = panes[panes.length - 1], root = page.querySelector(".zgames");
      if (!root) return;
      if (!page.classList.contains("r8-gpage")) page.classList.add("r8-gpage");
      if (!root.classList.contains("r8-g")) root.classList.add("r8-g");
      var sx = root.querySelector(".sxg");
      if (sx) {
        if (!sx.__r9) build(sx, root);
        else { var grid = sx.querySelector(".sxg-allgrid"); if (G.loaded && grid && !grid.__r10key) G.render(root); else sync(sx, root); }
      }
      brandTabs();
    } catch (e) {}
  }
  var tabsEl = document.getElementById("tabs");
  if (tabsEl) new MutationObserver(function () { brandTabs(); }).observe(tabsEl, { childList: true, subtree: true });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "/" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var t = ev.target, tag = (t && t.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || (t && t.isContentEditable)) return;
    var list = document.querySelectorAll("#viewport .pane.active .r8-g .sxg-q"); if (!list.length) return;
    var qEl = list[list.length - 1];
    ev.preventDefault(); ev.stopPropagation(); qEl.focus(); qEl.select();
  }, true);
  setInterval(tick, 160);
  setTimeout(tick, 60);
})();
