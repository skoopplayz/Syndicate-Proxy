// Zodiac-style layouts for the Extensions manager and the Web Store. The app
// builds these pages; this module rebuilds their markup around the same
// elements, so the app's own click handlers keep working.
(function () {
  "use strict";
  // Syndicate accounts are removed: skip the startup profile picker and drop
  // the profile button if the page markup still has it.
  try { sessionStorage.setItem("syndicate.started", "1"); } catch (e) {}
  try { var pf = document.getElementById("btn-profile"); if (pf) pf.remove(); } catch (e) {}
  // Extra icon symbols for the modules that index.html may not list yet.
  (function () {
    var host = document.querySelector("svg[style*='display:none'], body > svg");
    if (!host) return;
    var extra = {
      "i-check": '<path d="M9.55 17.6L4.4 12.45l1.4-1.4 3.75 3.75 8.65-8.65 1.4 1.4z"/>',
      "i-spark": '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
      "i-code": '<path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6z"/>',
      "i-keyboard": '<path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/>',
      "i-open": '<path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>'
    };
    for (var id in extra) {
      if (document.getElementById(id)) continue;
      var sym = document.createElementNS("http://www.w3.org/2000/svg", "symbol");
      sym.setAttribute("id", id);
      sym.setAttribute("viewBox", "0 0 24 24");
      sym.innerHTML = extra[id];
      host.appendChild(sym);
    }
  })();
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function svg(name, cls) { return '<svg class="' + (cls || "ic") + '"><use href="#i-' + name + '"/></svg>'; }
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._zt);
    toast._zt = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function devMode() { try { return localStorage.getItem("syndicate.devMode") === "1"; } catch (e) { return false; } }
  function setDevMode(on) { try { localStorage.setItem("syndicate.devMode", on ? "1" : "0"); } catch (e) {} }

  // ---- Extensions manager ---------------------------------------------------
  function convertRow(row) {
    row.classList.add("ex-card");
    var icon = row.querySelector(".ext-icon, .favicon");
    var rtext = row.querySelector(".rtext");
    var popup = row.querySelector("[data-popup]");
    var pin = row.querySelector("[data-pin]");
    var tog = row.querySelector("[data-toggle]");
    var rem = row.querySelector("[data-remove]");
    var main = el("div", "ex-main");
    if (icon) { var iw = el("div", "ex-iconw"); iw.appendChild(icon); main.appendChild(iw); }
    if (rtext) { rtext.classList.add("ex-content"); main.appendChild(rtext); }
    var strip = el("div", "ex-strip");
    if (popup) { popup.classList.add("cp-btn"); popup.textContent = "Details"; strip.appendChild(popup); }
    if (pin) { pin.classList.add("cp-btn", "cp-btn-pin"); strip.appendChild(pin); }
    strip.appendChild(el("span", "cp-spacer"));
    if (tog) {
      var on = tog.getAttribute("data-on") !== "0";
      tog.classList.add("cp-toggle");
      tog.textContent = "";
      tog.setAttribute("role", "switch");
      tog.setAttribute("aria-checked", on ? "true" : "false");
      tog.title = on ? "Turn off" : "Turn on";
      strip.appendChild(tog);
    }
    if (rem) { rem.classList.add("cp-btn", "cp-btn-rm"); rem.textContent = "Remove"; strip.appendChild(rem); }
    row.innerHTML = "";
    row.appendChild(main);
    row.appendChild(strip);
  }

  function setupExt(cp) {
    cp.dataset.z = "ext";
    cp.classList.add("zcp", "z-ext");
    var head = cp.querySelector(".cp-head");
    var h1 = head ? head.querySelector("h1") : null;
    var storeBtn = cp.querySelector('[data-act="store"]');
    var loadLabel = cp.querySelector("label.btn.primary");
    var devCard = null, listCard = null, emptyNode = null;
    var cards = cp.querySelectorAll(":scope > .card");
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var empty = c.querySelector(".empty");
      if (empty) { emptyNode = empty; listCard = c; }
      else if (c.querySelector("[data-popup],[data-toggle],[data-remove],[data-pin]")) listCard = c;
      else devCard = c;
    }
    // toolbar
    var toolbar = el("div", "cp-toolbar");
    var left = el("div", "cp-toolbar-left");
    if (h1) left.appendChild(h1);
    var center = el("div", "cp-toolbar-center");
    var search = el("label", "cp-search", svg("search") + '<input type="search" placeholder="Search extensions" spellcheck="false" aria-label="Search extensions">');
    center.appendChild(search);
    var right = el("div", "cp-toolbar-right");
    if (loadLabel) {
      loadLabel.classList.add("cp-load");
      loadLabel.style.display = devMode() ? "" : "none";
      right.appendChild(loadLabel);
    }
    var devBtn = el("button", "cp-toggle", "");
    devBtn.type = "button";
    devBtn.title = "Developer mode";
    devBtn.setAttribute("role", "switch");
    right.appendChild(el("span", "ex-devlabel", "Developer mode"));
    right.appendChild(devBtn);
    var syncDev = function () {
      var on = devMode();
      devBtn.classList.toggle("on", on);
      devBtn.setAttribute("aria-checked", on ? "true" : "false");
      if (loadLabel) loadLabel.style.display = on ? "" : "none";
    };
    syncDev();
    devBtn.addEventListener("click", function () { setDevMode(!devMode()); syncDev(); });
    toolbar.appendChild(left); toolbar.appendChild(center); toolbar.appendChild(right);

    // side + content
    var main = el("div", "cp-main");
    var side = el("aside", "cp-side");
    var navs = [
      ["my", "ext", "My extensions", true],
      ["users", "code", "Userscripts", false],
      ["keys", "keyboard", "Keyboard shortcuts", false],
      ["sep"],
      ["store", "open", "Open Web Store", false],
      ["install", "add", "Install by ID", false],
    ];
    navs.forEach(function (n) {
      if (n[0] === "sep") { side.appendChild(el("div", "cp-sep")); return; }
      var a = el("a", "cp-nav" + (n[3] ? " sel" : ""), svg(n[1]) + "<span>" + n[2] + "</span>");
      a.setAttribute("data-zact", n[0]);
      a.setAttribute("role", "button");
      a.tabIndex = 0;
      side.appendChild(a);
    });
    var content = el("div", "cp-content");
    var wrap = el("div", "ex-wrap");
    var grid = el("div", "ex-grid");
    if (listCard) {
      var rows = listCard.querySelectorAll(".row");
      for (var r = 0; r < rows.length; r++) { convertRow(rows[r]); grid.appendChild(rows[r]); }
    }
    var panel = el("div", "ex-panel");
    panel.hidden = true;
    if (emptyNode) wrap.appendChild(emptyNode); else wrap.appendChild(grid);
    wrap.appendChild(panel);
    content.appendChild(wrap);
    main.appendChild(side);
    main.appendChild(content);

    if (head) head.remove();
    if (devCard) devCard.remove();
    if (listCard) listCard.remove();
    if (storeBtn) { storeBtn.style.display = "none"; cp.appendChild(storeBtn); }
    cp.appendChild(toolbar);
    cp.appendChild(main);

    // search
    var q = search.querySelector("input");
    q.addEventListener("input", function () {
      var v = (q.value || "").trim().toLowerCase();
      var cards2 = grid.querySelectorAll(".ex-card");
      var shown = 0;
      for (var k = 0; k < cards2.length; k++) {
        var nm = cards2[k].querySelector(".rname");
        var t = nm ? (nm.textContent || "").toLowerCase() : "";
        var ok = !v || t.indexOf(v) >= 0;
        cards2[k].style.display = ok ? "" : "none";
        if (ok) shown++;
      }
      var emp = wrap.querySelector(".ex-nores");
      if (cards2.length && !shown) {
        if (!emp) { emp = el("div", "empty ex-nores", "No extensions match that search."); wrap.appendChild(emp); }
      } else if (emp) emp.remove();
    });

    // side navigation
    side.addEventListener("click", function (ev) {
      var a = ev.target.closest ? ev.target.closest("[data-zact]") : null;
      if (!a) return;
      var act = a.getAttribute("data-zact");
      if (act === "store") { if (storeBtn) storeBtn.click(); return; }
      if (act === "install") {
        if (storeBtn) storeBtn.click();
        setTimeout(function () { var f = document.querySelector("#viewport .pane.active .ws-id"); if (f) f.focus(); }, 650);
        return;
      }
      side.querySelectorAll(".cp-nav").forEach(function (x) { x.classList.toggle("sel", x === a); });
      if (act === "my") {
        panel.hidden = true;
        if (emptyNode) emptyNode.hidden = false; else grid.hidden = false;
        return;
      }
      if (emptyNode) emptyNode.hidden = true; else grid.hidden = true;
      panel.hidden = false;
      if (act === "users") panel.innerHTML = '<div class="ex-panel-h">Userscripts</div><p>Userscripts run through Tampermonkey. Install Tampermonkey from the Web Store to add and manage them.</p>';
      else panel.innerHTML = '<div class="ex-panel-h">Keyboard shortcuts</div><p><b>Ctrl+T</b> New tab · <b>Ctrl+W</b> Close tab · <b>Ctrl+L</b> Address bar · <b>Ctrl+D</b> Bookmark · <b>Ctrl+R</b> Reload · <b>Ctrl+Shift+B</b> Bookmarks bar</p>';
    });
  }

  // ---- Web Store -------------------------------------------------------------
  var WS_CHIPS = ["Productivity", "Privacy", "Dark mode", "Shopping", "Developer tools", "Accessibility", "Fun", "Ad blockers"];

  function setupWs(cp) {
    cp.dataset.z = "ws";
    cp.classList.add("zcp", "z-ws");
    var bar = cp.querySelector(".ws-bar");
    var search = cp.querySelector(".ws-search");
    var cats = cp.querySelector(".ws-cats");
    var install = cp.querySelector(".ws-install");
    var grid = cp.querySelector(".ws-grid");
    var note = cp.querySelector(".ws-note");
    if (!grid) return;
    var top = el("header", "ws-top");
    var brand = el("div", "ws-brand", '<span class="ws-logo">' + svg("ext") + "</span><h1>Extensions</h1>");
    top.appendChild(brand);
    if (search) top.appendChild(search);
    if (cats) top.appendChild(cats);
    if (bar) bar.remove();

    var chips = el("div", "ws-chips");
    chips.appendChild(el("button", "ws-chip sel", "All"));
    chips.querySelector(".ws-chip").setAttribute("data-wchip", "");
    WS_CHIPS.forEach(function (c) {
      var b = el("button", "ws-chip", c);
      b.setAttribute("data-wchip", c);
      chips.appendChild(b);
    });
    chips.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-wchip]") : null;
      if (!b) return;
      chips.querySelectorAll(".ws-chip").forEach(function (x) { x.classList.toggle("sel", x === b); });
      if (!search) return;
      var inp = search.querySelector("input");
      if (!inp) return;
      inp.value = b.getAttribute("data-wchip") || "";
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.focus();
    });

    var sec = el("section", "ws-sec");
    sec.appendChild(el("h2", "", "Chrome Web Store"));
    sec.appendChild(grid);
    var order = [top, chips, sec];
    if (install) order.push(install);
    if (note) order.push(note);
    for (var i = 0; i < order.length; i++) cp.appendChild(order[i]);
  }

  // ---- Apps page -------------------------------------------------------------
  var APPS_IC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" fill="currentColor"/></svg>';
  var GAME_IC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.58 16.09l-1.09-7.66C20.21 6.46 18.52 5 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" fill="currentColor"/></svg>';
  var APP_CATS = [
    ["Communication", ["Discord", "WhatsApp", "Telegram", "Messenger", "Slack", "Zoom", "Gmail", "Outlook", "Snapchat"]],
    ["Media", ["Spotify", "YouTube", "Twitch", "Netflix", "Hulu", "Prime Video", "Disney+", "SoundCloud", "TikTok", "Instagram", "Pinterest", "X", "Reddit", "IMDb", "Letterboxd"]],
    ["Productivity", ["Notion", "Trello", "Google Drive", "Google Docs", "Google Sheets", "Google Maps", "Google Translate", "Duolingo", "Khan Academy", "Wikipedia"]],
    ["Design", ["Canva", "Figma", "Excalidraw", "Tldraw", "Photopea"]],
    ["Developer", ["GitHub", "Stack Overflow", "CodePen", "Replit"]],
    ["Games & fun", ["Roblox", "now.gg", "Itch.io"]],
    ["Shopping", ["Amazon", "eBay"]]
  ];
  function appCat(name) {
    for (var i = 0; i < APP_CATS.length; i++) if (APP_CATS[i][1].indexOf(name) >= 0) return APP_CATS[i][0];
    return "Other";
  }
  function setupApps(grid) {
    if (grid.dataset.z) return;
    var cards = [].slice.call(grid.querySelectorAll(":scope > .app-card"));
    if (!cards.length) return;
    grid.dataset.z = "apps";
    grid.classList.add("zapps");
    var head = el("div", "zapps-head", '<span class="zapps-ic">' + APPS_IC + '</span><h1>Apps</h1>');
    var search = el("label", "zapps-search", svg("search") + '<input class="zapps-q" type="search" placeholder="Search ' + cards.length + ' apps" aria-label="Search apps">');
    var filter = el("select", "zapps-filter");
    filter.setAttribute("aria-label", "Filter apps");
    filter.innerHTML = '<option value="all">All apps</option>' + APP_CATS.map(function (c) { return '<option value="' + c[0] + '">' + c[0] + '</option>'; }).join("") + '<option value="Other">Other</option>';
    head.appendChild(search);
    head.appendChild(filter);
    var label = el("div", "zapps-label", "Featured");
    var list = el("div", "zapps-list");
    cards.forEach(function (c) {
      c.classList.add("zapp");
      var ic = c.querySelector(".favicon");
      if (ic) {
        ic.classList.add("zapp-ic");
        if (!ic.querySelector(".zapp-fb")) {
          var nm = c.querySelector(".app-name");
          ic.appendChild(el("span", "zapp-fb", nm ? (nm.textContent || "?").trim().charAt(0).toUpperCase() : "?"));
        }
      }
      list.appendChild(c);
    });
    grid.innerHTML = "";
    grid.appendChild(head);
    grid.appendChild(label);
    grid.appendChild(list);
    var draw = function () {
      var q = (search.querySelector("input").value || "").trim().toLowerCase();
      var cat = filter.value;
      var all = list.querySelectorAll(":scope > .app-card");
      var shown = 0;
      for (var i = 0; i < all.length; i++) {
        var nmEl = all[i].querySelector(".app-name");
        var dsEl = all[i].querySelector(".app-desc");
        var nm = nmEl ? (nmEl.textContent || "") : "";
        var ds = dsEl ? (dsEl.textContent || "") : "";
        var ok = (cat === "all" || appCat(nm.trim()) === cat) && (!q || nm.toLowerCase().indexOf(q) >= 0 || ds.toLowerCase().indexOf(q) >= 0);
        all[i].style.display = ok ? "" : "none";
        if (ok) shown++;
      }
      var emp = list.querySelector(".zapps-nores");
      if (!shown) { if (!emp) { emp = el("div", "empty zapps-nores", "No apps match that search."); list.appendChild(emp); } }
      else if (emp) emp.remove();
    };
    search.querySelector("input").addEventListener("input", draw);
    filter.addEventListener("change", draw);
  }

  // ---- Games page (re-uses the GM Shelf layout the app builds) --------------
  function setupGames(grid) {
    if (grid.dataset.z) return;
    var gEl = grid.querySelector(".gs-grid");
    if (!gEl) return;
    grid.dataset.z = "games";
    grid.classList.add("zapps", "zgames");
    var head = el("div", "zapps-head", '<span class="zapps-ic">' + GAME_IC + '</span><h1>Games</h1>');
    var bar = grid.querySelector(".gs-bar");
    var searchBox = grid.querySelector(".gs-search");
    var count = grid.querySelector(".gs-count");
    var tabs = grid.querySelector(".games-tabs");
    var moreWrap = grid.querySelector(".gs-more-wrap");
    if (searchBox) {
      searchBox.classList.add("zapps-search");
      if (!searchBox.querySelector("svg")) searchBox.insertAdjacentHTML("afterbegin", svg("search"));
      head.appendChild(searchBox);
    }
    if (count) { count.classList.add("zapps-count"); head.appendChild(count); }
    if (tabs) {
      tabs.classList.add("zapps-tabs");
      var tb = tabs.querySelectorAll(".games-tab");
      for (var i = 0; i < tb.length; i++) { tb[i].classList.add("zapps-tab"); if (tb[i].classList.contains("on")) tb[i].classList.add("sel"); }
      tabs.addEventListener("click", function (ev) {
        var t = ev.target.closest ? ev.target.closest("[data-gs-src]") : null;
        if (!t) return;
        tabs.querySelectorAll(".games-tab").forEach(function (b) { b.classList.toggle("sel", b === t); });
      }, true);
    }
    if (bar) bar.remove();
    grid.innerHTML = "";
    grid.appendChild(head);
    if (tabs) grid.appendChild(tabs);
    grid.appendChild(gEl);
    if (moreWrap) grid.appendChild(moreWrap);
  }

  function inject() {
    var panes = document.querySelectorAll("#viewport .pane.active .page");
    if (!panes.length) return;
    var page = panes[panes.length - 1];
    var cps = page.querySelectorAll(":scope > .cp");
    for (var i = 0; i < cps.length; i++) {
      var cp = cps[i];
      if (cp.classList.contains("ws") && !cp.dataset.z) { setupWs(cp); continue; }
      var h = cp.querySelector(".cp-head h1");
      var title = h ? (h.textContent || "").trim() : "";
      if (title === "Extensions" && !cp.dataset.z) { setupExt(cp); continue; }
      var grid = cp.querySelector(":scope > .app-grid");
      if (grid) {
        if (title === "Apps") setupApps(grid);
        else if (title === "Games") setupGames(grid);
      }
    }
  }
  var timer = 0;
  function soon() { clearTimeout(timer); timer = setTimeout(inject, 60); }
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
  setInterval(inject, 500);
})();
