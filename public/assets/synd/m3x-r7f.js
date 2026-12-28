/* ===== Round 7f: Chrome 1:1 bookmarks bar + bookmarks manager ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var FOLDER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="currentColor"/></svg>';

  // 1. Bookmarks bar: clean Chrome metrics, keep native click handlers + favicons.
  var barSig = "";
  function bar() {
    var b = document.getElementById("bookmarks-bar"); if (!b) return;
    if (getComputedStyle(b).display === "none") { barSig = ""; return; }
    var items = qa(".bm[data-bm]", b);
    var sig = items.map(function (x) { return x.getAttribute("data-bm") + "|" + x.getAttribute("title") + "|" + (x.querySelector(".bl") ? x.querySelector(".bl").textContent : ""); }).join("\n");
    var hasAll = !!q(".bm-all", b);
    if (sig === barSig && hasAll && b.classList.contains("r7-bar")) return;
    barSig = sig;
    var html = items.map(function (x) {
      var fav = x.querySelector(".bfav"), bl = x.querySelector(".bl");
      return '<button type="button" class="bm" data-bm="' + esc(x.getAttribute("data-bm")) + '" title="' + esc(x.getAttribute("title")) + '"><span class="bfav">' + (fav ? fav.innerHTML : "") + '</span><span class="bl">' + esc(bl ? bl.textContent : "") + '</span></button>';
    }).join("");
    if (items.length) html += '<span class="bm-sep"></span>';
    html += '<button type="button" class="bm bm-all" data-act="all-bookmarks" title="Bookmark manager">' + FOLDER + '<span class="bl">All bookmarks</span></button>';
    b.innerHTML = html;
    b.classList.add("r7-bar");
  }

  // 2. Bookmarks manager: Chrome layout (header + search, folder sidebar, list).
  function enhancer(cp) {
    if (cp.__r7bm) return;
    var head = q(".cp-head", cp);
    if (!head || !/bookmarks/i.test((head.querySelector("h1") || {}).textContent || "")) return;
    var card = null, cs = qa(":scope > .card", cp);
    for (var i = 0; i < cs.length; i++) if (!card) card = cs[i];
    if (!card) return;
    cp.__r7bm = 1;
    var shell = document.createElement("div"); shell.className = "r7-bm-shell";
    shell.innerHTML =
      '<div class="r7-bm-top"><div class="r7-bm-title"><h1>Bookmarks</h1><span class="r7-bm-sub">Bookmark manager</span></div>' +
      '<label class="r7-bm-srch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z" fill="currentColor"/></svg><input id="r7-bm-q" type="search" placeholder="Search bookmarks" aria-label="Search bookmarks" spellcheck="false"></label></div>' +
      '<div class="r7-bm-body"><aside class="r7-bm-side" aria-label="Bookmark folders">' +
      '<button type="button" class="r7-bm-folder on" data-r7folder="bar"><svg viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-8l-2-2z" fill="currentColor"/></svg><span>Bookmarks bar</span></button>' +
      '<button type="button" class="r7-bm-folder" data-r7folder="other"><svg viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>Other bookmarks</span></button>' +
      '<div class="r7-bm-count"></div></aside><main class="r7-bm-main"></main></div>';
    var main = shell.querySelector(".r7-bm-main");
    card.classList.add("r7-bm-list");
    main.appendChild(card);
    if (head.parentNode) head.remove();
    cp.insertBefore(shell, cp.firstChild);
    function count() { var n = qa(".row", card).length; var c = q(".r7-bm-count", shell); if (c) c.textContent = n + (n === 1 ? " bookmark" : " bookmarks"); }
    count();
    cp.addEventListener("click", function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      var f = t.closest(".r7-bm-folder");
      if (f) { qa(".r7-bm-folder", shell).forEach(function (x) { x.classList.toggle("on", x === f); }); return; }
      var row = t.closest(".row");
      if (row && !t.closest("button") && !t.closest("a")) { var ob = row.querySelector("[data-open]"); if (ob) ob.click(); }
    });
    var inp = q("#r7-bm-q", shell);
    if (inp) inp.addEventListener("input", function () {
      var v = inp.value.trim().toLowerCase(), rows = qa(".row", card), shown = 0;
      rows.forEach(function (r) { var ok = !v || (r.textContent || "").toLowerCase().indexOf(v) >= 0; r.hidden = !ok; if (ok) shown++; });
      var emp = q(".empty", card);
      if (emp) emp.hidden = !!rows.length && shown > 0;
    });
  }
  function tick() {
    try { bar(); } catch (e) {}
    try {
      var cps = qa("#viewport .pane.active .cp");
      for (var i = 0; i < cps.length; i++) enhancer(cps[i]);
    } catch (e) {}
  }
  setInterval(tick, 260);
  setTimeout(tick, 150);
})();
