// Syndicate UI extras: Chromium-style right-click menu, bookmarks bar toggle,
// and new-tab pinned shortcuts.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ic(n) { return '<svg class="ic"><use href="#i-' + n + '"/></svg>'; }
  function readLS(k, fb) { try { var v = localStorage.getItem("syndicate." + k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function writeLS(k, v) { try { localStorage.setItem("syndicate." + k, JSON.stringify(v)); } catch (e) {} }
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2000);
  }
  function go(url) {
    var u = document.getElementById("urlbar");
    if (!u) return;
    u.value = url;
    u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }
  function curUrl() { var u = document.getElementById("urlbar"); return u ? (u.value || "").trim() : ""; }
  function copy(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () {}, function () {}); return; }
    } catch (e) {}
    try { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); } catch (e) {}
  }

  // ---- styles ---------------------------------------------------------------
  var style = document.createElement("style");
  style.textContent =
    '.cx-menu{position:fixed;z-index:2000;min-width:232px;max-width:340px;padding:5px 0;background:var(--cr-card,#fff);color:var(--cr-text,#202124);border-radius:8px;box-shadow:var(--cr-shadow-popup,0 4px 8px rgba(0,0,0,.25));font:13px/1.35 var(--cr-font,"Segoe UI",Roboto,Arial,sans-serif);user-select:none;animation:cxin .08s ease-out}' +
    '@keyframes cxin{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:none}}' +
    '.cx-item{display:flex;align-items:center;gap:12px;width:100%;height:30px;padding:0 14px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;white-space:nowrap}' +
    '.cx-item:hover:not(:disabled){background:var(--cr-hover,rgba(32,33,36,.08))}' +
    '.cx-item:disabled{color:var(--cr-text-2,#5f6368);opacity:.55;cursor:default}' +
    '.cx-lb{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis}' +
    '.cx-sc{color:var(--cr-text-2,#5f6368);font-size:11.5px;letter-spacing:.2px}' +
    '.cx-sep{height:1px;background:var(--cr-sep,#dadce0);margin:5px 0}' +
    '.sg-box{position:fixed;z-index:1500;background:var(--cr-card,#fff);color:var(--cr-text,#202124);border-radius:0 0 12px 12px;box-shadow:var(--cr-shadow-popup,0 4px 8px rgba(0,0,0,.25));padding:4px 0 8px;overflow:hidden;font:14px var(--cr-font,"Segoe UI",Roboto,Arial,sans-serif)}' +
    '.sg-row{display:flex;align-items:center;gap:12px;height:34px;padding:0 16px;cursor:pointer;white-space:nowrap}' +
    '.sg-row.on{background:var(--cr-hover,rgba(32,33,36,.08))}' +
    '.sg-row .ic{width:16px;height:16px;color:var(--cr-text-2,#5f6368);flex:0 0 16px}' +
    '.sg-t{overflow:hidden;text-overflow:ellipsis;color:var(--cr-text,#202124)}' +
    '.sg-t b{font-weight:700}' +
    '.sg-hint{color:var(--cr-text-2,#5f6368);font-size:12px;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}' +
    '.fx-hidden{display:none!important}';
  document.head.appendChild(style);

  // ---- bookmarks bar visibility --------------------------------------------
  function bmVisible() {
    var s = readLS("settings", {});
    return !(s && typeof s === "object" && s.bookmarksBar === false);
  }
  function findBookmark(id) {
    var arr = readLS("bookmarks", []);
    if (!Array.isArray(arr)) return null;
    for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(id)) return arr[i];
    return null;
  }
  function bmFav(url) {
    try {
      var h = new URL(url).hostname;
      if (!h) return ic("bookmark");
      return '<img class="fav-img" src="/api/favicon?u=' + encodeURIComponent(h) + '" alt="" data-fb="' + esc((h.replace(/^www\./, "")[0] || "W").toUpperCase()) + '">';
    } catch (e) { return ic("bookmark"); }
  }
  function renderBmBar(force) {
    var bar = document.getElementById("bookmarks-bar");
    if (!bar) return;
    if (!bmVisible()) { bar.style.display = "none"; return; }
    bar.style.display = "";
    if (force || !bar.children.length) {
      var arr = readLS("bookmarks", []);
      if (!Array.isArray(arr)) arr = [];
      var items = arr.map(function (b) {
        return '<button class="bm" data-bm="' + esc(b.id) + '" title="' + esc((b.title || b.url) + "\n" + b.url) + '"><span class="bfav">' + bmFav(b.url) + '</span><span class="bl">' + esc(b.title || b.url) + '</span></button>';
      }).join("");
      var all = '<button class="bm bm-all" data-act="all-bookmarks">' + ic("bookmark") + '<span class="bl">All bookmarks</span></button>';
      bar.innerHTML = items + (items ? '<span class="bm-sep"></span>' : "") + all;
    }
  }
  function setBmBar(on) {
    var s = readLS("settings", {});
    if (!s || typeof s !== "object") s = {};
    s.bookmarksBar = !!on;
    writeLS("settings", s);
    var bar = document.getElementById("bookmarks-bar");
    if (bar) {
      if (!on) bar.style.display = "none";
      else { bar.style.display = ""; renderBmBar(!bar.children.length); }
    }
    updateBmMenuRow();
    toast(on ? "Bookmarks bar shown" : "Bookmarks bar hidden");
  }
  function updateBmMenuRow() {
    var lb = document.querySelector("#menu [data-fx-bmbar] .fx-bm-lb");
    if (lb) lb.textContent = bmVisible() ? "Hide bookmarks bar" : "Show bookmarks bar";
  }
  function injectMenuRow() {
    var menu = document.getElementById("menu");
    if (!menu || menu.querySelector("[data-fx-bmbar]")) return;
    var row = document.createElement("button");
    row.className = "mi";
    row.setAttribute("data-fx-bmbar", "1");
    row.innerHTML = ic("bookmark") + '<span class="fx-bm-lb">Hide bookmarks bar</span>';
    var settings = menu.querySelector('[data-act="settings"]');
    if (settings) menu.insertBefore(row, settings); else menu.appendChild(row);
    row.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setBmBar(!bmVisible());
      menu.hidden = true;
    });
    updateBmMenuRow();
  }
  document.addEventListener("keydown", function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && !ev.altKey && (ev.key || "").toLowerCase() === "b") {
      ev.preventDefault();
      ev.stopPropagation();
      setBmBar(!bmVisible());
    }
  }, true);
  renderBmBar(false);

  // ---- Chromium-style right-click menu -------------------------------------
  var ctx = null;
  function closeCtx() { if (ctx) { ctx.remove(); ctx = null; } }
  function showCtx(x, y, items) {
    closeCtx();
    var m = document.createElement("div");
    m.className = "cx-menu";
    m.id = "cr-ctx";
    m.setAttribute("role", "menu");
    m.innerHTML = items.map(function (it) {
      if (it === "-") return '<div class="cx-sep"></div>';
      return '<button class="cx-item" role="menuitem"' + (it.disabled ? " disabled" : "") + ' data-cx="' + esc(it.id) + '"><span class="cx-lb">' + esc(it.label) + '</span>' + (it.key ? '<span class="cx-sc">' + esc(it.key) + '</span>' : "") + '</button>';
    }).join("");
    document.body.appendChild(m);
    var r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, window.innerWidth - r.width - 4)) + "px";
    m.style.top = Math.max(4, Math.min(y, window.innerHeight - r.height - 4)) + "px";
    m.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest(".cx-item") : null;
      if (!b || b.disabled) return;
      var id = b.getAttribute("data-cx");
      var it = null;
      for (var i = 0; i < items.length; i++) if (items[i] !== "-" && items[i].id === id) it = items[i];
      closeCtx();
      if (it && it.run) it.run();
    });
    m.addEventListener("contextmenu", function (ev) { ev.preventDefault(); ev.stopPropagation(); });
    ctx = m;
  }
  function doPrint() {
    try {
      var ifr = document.querySelector("#viewport .pane.active iframe");
      if (ifr && ifr.contentWindow) { ifr.contentWindow.focus(); ifr.contentWindow.print(); return; }
    } catch (e) {}
    window.print();
  }
  function pageItems() {
    var back = document.getElementById("btn-back");
    var fwd = document.getElementById("btn-forward");
    var rel = document.getElementById("btn-reload");
    var url = curUrl();
    var web = /^https?:\/\//i.test(url);
    return [
      { id: "back", label: "Back", key: "Alt+Left", disabled: !back || back.disabled, run: function () { if (back) back.click(); } },
      { id: "fwd", label: "Forward", key: "Alt+Right", disabled: !fwd || fwd.disabled, run: function () { if (fwd) fwd.click(); } },
      { id: "reload", label: "Reload", key: "Ctrl+R", run: function () { if (rel) rel.click(); } },
      "-",
      { id: "print", label: "Print\u2026", key: "Ctrl+P", run: doPrint },
      "-",
      { id: "copyurl", label: "Copy page link", disabled: !web, run: function () { copy(curUrl()); toast("Link copied"); } },
      { id: "bookmark", label: "Bookmark this page", key: "Ctrl+D", disabled: !web, run: function () { var s = document.getElementById("btn-star"); if (s) s.click(); } },
      "-",
      { id: "bmtoggle", label: bmVisible() ? "Hide bookmarks bar" : "Show bookmarks bar", key: "Ctrl+Shift+B", run: function () { setBmBar(!bmVisible()); } }
    ];
  }
  function bmItems(bmId) {
    if (bmId) {
      var b = findBookmark(bmId);
      return [
        { id: "opennew", label: "Open in new tab", disabled: !b, run: function () { if (b) window.open(b.url, "_blank", "noopener"); } },
        { id: "copy", label: "Copy link", disabled: !b, run: function () { if (b) { copy(b.url); toast("Link copied"); } } },
        "-",
        { id: "edit", label: "Edit", disabled: !b, run: function () {
          if (!b) return;
          var t = window.prompt("Bookmark name", b.title || b.url);
          if (t === null) return;
          var arr = readLS("bookmarks", []);
          for (var i = 0; i < arr.length; i++) if (String(arr[i].id) === String(b.id)) arr[i].title = t.trim() || arr[i].url;
          writeLS("bookmarks", arr);
          renderBmBar(true);
          toast("Bookmark updated");
        } },
        { id: "del", label: "Delete", disabled: !b, run: function () {
          if (!b) return;
          var arr = readLS("bookmarks", []).filter(function (x) { return String(x.id) !== String(b.id); });
          writeLS("bookmarks", arr);
          renderBmBar(true);
          toast("Bookmark removed");
        } }
      ];
    }
    return [
      { id: "all", label: "Show all bookmarks", run: function () { go("syndicate://bookmarks"); } },
      "-",
      { id: "addpage", label: "Bookmark this page", key: "Ctrl+D", disabled: !/^https?:\/\//i.test(curUrl()), run: function () { var s = document.getElementById("btn-star"); if (s) s.click(); } },
      "-",
      { id: "bmtoggle", label: bmVisible() ? "Hide bookmarks bar" : "Show bookmarks bar", key: "Ctrl+Shift+B", run: function () { setBmBar(!bmVisible()); } }
    ];
  }
  function tabItems(tabEl) {
    return [
      { id: "newtab", label: "New tab", key: "Ctrl+T", run: function () { var n = document.getElementById("newtab"); if (n) n.click(); } },
      { id: "reload", label: "Reload", key: "Ctrl+R", run: function () {
        if (!tabEl.classList.contains("active")) { var ttl = tabEl.querySelector(".title") || tabEl; ttl.click(); }
        var r = document.getElementById("btn-reload"); if (r) r.click();
      } },
      "-",
      { id: "close", label: "Close", key: "Ctrl+W", run: function () { var c = tabEl.querySelector("[data-close]"); if (c) c.click(); } }
    ];
  }
  function isEditable(t) {
    return !!(t && t.closest && t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"));
  }
  document.addEventListener("contextmenu", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (ctx && ctx.contains(t)) return;
    if (t.closest("#cr-ctx")) { ev.preventDefault(); return; }
    closeCtx();
    if (isEditable(t)) return; // keep the browser's own menu for text fields
    if (t.closest("#menu, #ext-menu, #site-info, #cr-suggest, #ext-popup, #toast")) return;
    var bm = t.closest("[data-bm]");
    if (bm) { ev.preventDefault(); showCtx(ev.clientX, ev.clientY, bmItems(bm.getAttribute("data-bm"))); return; }
    if (t.closest("#bookmarks-bar")) { ev.preventDefault(); showCtx(ev.clientX, ev.clientY, bmItems(null)); return; }
    var tabEl = t.closest(".tab");
    if (tabEl) { ev.preventDefault(); showCtx(ev.clientX, ev.clientY, tabItems(tabEl)); return; }
    if (t.closest("#viewport")) { ev.preventDefault(); showCtx(ev.clientX, ev.clientY, pageItems()); return; }
  }, true);
  // Right-clicks inside proxied pages do not reach this document, so hook the active frame document.
  function hookFrames() {
    var frames = document.querySelectorAll("#viewport .pane.active iframe");
    for (var i = 0; i < frames.length; i++) {
      (function (f) {
        try {
          var doc = f.contentDocument;
          if (!doc || doc.__syndCtxHooked) return;
          doc.__syndCtxHooked = true;
          doc.addEventListener("contextmenu", function (e) {
            var t = e.target;
            if (t && t.closest && t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return;
            e.preventDefault();
            var r = f.getBoundingClientRect();
            showCtx(e.clientX + r.left, e.clientY + r.top, pageItems());
          }, true);
        } catch (err) {}
      })(frames[i]);
    }
  }
  document.addEventListener("mousedown", function (ev) { if (ctx && !ctx.contains(ev.target)) closeCtx(); }, true);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeCtx(); }, true);
  window.addEventListener("resize", closeCtx);
  window.addEventListener("blur", closeCtx);
  window.addEventListener("scroll", closeCtx, true);

  // ---- new-tab shortcuts: Apps, Games, AI, Extensions only ------------------
  var PIN_ORDER = ["Apps", "Games", "AI", "Extensions"];
  var AI_SVG = '<svg class="ic ai-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" fill="currentColor"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" fill="currentColor"/></svg>';
  function fixShortcuts() {
    var ntp = document.querySelector("#viewport .pane.active .ntp .ntp-shortcuts");
    if (!ntp) return;
    if (!ntp.querySelector("[data-ai-shortcut]")) {
      var ai = document.createElement("button");
      ai.className = "shortcut";
      ai.setAttribute("data-ai-shortcut", "1");
      ai.setAttribute("data-url", "syndicate://ai");
      ai.innerHTML = '<span class="sc-ic">' + AI_SVG + '</span>AI';
      ai.addEventListener("click", function () { go("syndicate://ai"); });
      ntp.appendChild(ai);
    }
    var kids = Array.prototype.slice.call(ntp.querySelectorAll(".shortcut"));
    for (var i = 0; i < kids.length; i++) {
      var lb = (kids[i].textContent || "").trim();
      if (PIN_ORDER.indexOf(lb) < 0) kids[i].remove();
    }
    for (var j = 0; j < PIN_ORDER.length; j++) {
      var all = Array.prototype.slice.call(ntp.querySelectorAll(".shortcut"));
      for (var k = 0; k < all.length; k++) if ((all[k].textContent || "").trim() === PIN_ORDER[j]) ntp.appendChild(all[k]);
    }
  }
  setInterval(fixShortcuts, 500);

  // ---- periodic housekeeping ------------------------------------------------
  setInterval(function () {
    hookFrames();
    injectMenuRow();
    if (!ctx && !bmVisible()) { var bar = document.getElementById("bookmarks-bar"); if (bar && bar.style.display !== "none") bar.style.display = "none"; }
  }, 700);
  setTimeout(function () { injectMenuRow(); hookFrames(); fixShortcuts(); }, 200);
})();
