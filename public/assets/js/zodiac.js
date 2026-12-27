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
      "i-open": '<path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>',
      "i-pin": '<path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/>',
      "i-dots": '<path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>'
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
    var folderBtn = el("button", "cp-btn cp-load cp-load-folder", svg("open") + "<span>Load folder</span>");
    folderBtn.type = "button";
    folderBtn.title = "Load an unpacked extension from a folder";
    folderBtn.style.display = devMode() ? "" : "none";
    folderBtn.addEventListener("click", function () { pickFolder(); });
    right.appendChild(folderBtn);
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
      if (folderBtn) folderBtn.style.display = on ? "" : "none";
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

  // ---- Sapphire access ------------------------------------------------------
  function getSapphire() {
    try {
      var sym = Symbol.for("controller frame handle");
      var list = document.querySelectorAll("iframe");
      for (var i = 0; i < list.length; i++) {
        var fr = list[i][sym];
        if (!fr || !fr.getPlugin) continue;
        var p = fr.getPlugin("sapphire");
        if (p && p.sapphire) return p.sapphire;
      }
    } catch (e) {}
    return null;
  }
  function pinnedList() {
    try { var a = JSON.parse(localStorage.getItem("syndicate.pinnedExts") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }

  // ---- Developer mode: load an unpacked extension folder --------------------
  var CRC = null;
  function crc32(u8) {
    if (!CRC) {
      CRC = new Uint32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        CRC[n] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    for (var i = 0; i < u8.length; i++) crc = CRC[(crc ^ u8[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  // Build a .zip (stored, no compression) from [{ path, data }]. Sapphire installs it as usual.
  function makeZip(files) {
    var enc = new TextEncoder();
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.path), data = f.data, crc = crc32(data), size = data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + size;
    });
    var cdStart = offset, cdSize = 0;
    central.forEach(function (p) { cdSize += p.length; });
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, cdStart, true);
    var out = new Uint8Array(cdStart + cdSize + 22), pos = 0;
    parts.concat(central, [new Uint8Array(end.buffer)]).forEach(function (p) { out.set(p, pos); pos += p.length; });
    return out.buffer;
  }
  window.__syndZip = makeZip;
  async function readDir(dir, prefix, out) {
    for (var e of dir.entries()) {
      var name = e[0], handle = e[1];
      if (name === ".git" || name === "node_modules" || name === ".DS_Store" || name === "__MACOSX") continue;
      var p = prefix ? prefix + "/" + name : name;
      if (handle.kind === "file") {
        var f = await handle.getFile();
        if (f.size > 8 * 1024 * 1024) continue;
        out.push({ path: p, data: new Uint8Array(await f.arrayBuffer()) });
      } else if (handle.kind === "directory") {
        await readDir(handle, p, out);
      }
      if (out.length > 600) break;
    }
  }
  async function pickFolder() {
    try {
      if (typeof window.showDirectoryPicker !== "function") {
        toast("This browser cannot open folders. Use Load unpacked with a .zip or .crx file.");
        return;
      }
      var dir = await window.showDirectoryPicker({ mode: "read" });
      var files = [];
      await readDir(dir, "", files);
      if (!files.length) { toast("That folder is empty."); return; }
      if (!files.some(function (f) { return f.path === "manifest.json"; })) { toast("No manifest.json in that folder."); return; }
      var s = getSapphire();
      for (var w = 0; !s && w < 8; w++) { await new Promise(function (r) { setTimeout(r, 500); }); s = getSapphire(); }
      if (!s) { toast("The extension engine is still starting. Try again in a moment."); return; }
      toast("Installing " + dir.name + "…");
      var id = await s.installExtension(makeZip(files), dir.name + ".zip");
      var info = window.__syndExtInfo ? window.__syndExtInfo(id) : null;
      toast("Extension installed: " + ((info && info.name) || id));
      setTimeout(function () { try { if (typeof window.__syndReloadExt === "function") window.__syndReloadExt(); } catch (e) {} }, 300);
    } catch (err) {
      if (err && err.name === "AbortError") return;
      toast("Install failed: " + (err && err.message ? err.message : err), 4000);
    }
  }

  // ---- Extensions panel: the Zodiac layout ----------------------------------
  function readManifests() {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open("sapphire_extensions");
        req.onerror = function () { resolve({}); };
        req.onsuccess = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains("extensions")) { resolve({}); return; }
          try {
            var g = db.transaction("extensions", "readonly").objectStore("extensions").getAll();
            g.onsuccess = function () { var map = {}; (g.result || []).forEach(function (m) { if (m && m.id) map[m.id] = m; }); resolve(map); };
            g.onerror = function () { resolve({}); };
          } catch (e) { resolve({}); }
        };
      } catch (e) { resolve({}); }
    });
  }
  function hasHostAccess(rec) {
    var man = (rec && rec.manifest) || {};
    var perms = [].concat(man.permissions || [], man.host_permissions || []);
    var cs = man.content_scripts || [];
    var hit = function (p) { return /<all_urls>|^(\*|https?|file|ftp):\/\//i.test(String(p)); };
    if (perms.some(hit)) return true;
    return cs.some(function (c) { return ((c && c.matches) || []).some(hit); });
  }
  var menuBusy = false;
  function decorateExtMenu() {
    var menu = document.getElementById("ext-menu");
    if (!menu || menuBusy) return;
    menuBusy = true;
    try {
      var head = menu.querySelector(".xm-head");
      if (head && !head.querySelector(".ep-close")) {
        var x = document.createElement("button");
        x.type = "button";
        x.className = "ep-close";
        x.title = "Close";
        x.setAttribute("aria-label", "Close");
        x.innerHTML = svg("close");
        x.addEventListener("click", function (ev) { ev.stopPropagation(); try { document.body.click(); } catch (e) { var b = document.getElementById("btn-ext"); if (b) b.click(); } });
        head.appendChild(x);
      }
      var list = menu.querySelector(".xm-list");
      if (list && !menu.querySelector(".ep-scroll")) {
        var scroll = el("div", "ep-scroll");
        var intro = el("div", "ep-intro");
        intro.innerHTML = '<div class="ep-lbl">No access needed</div><div class="ep-sub">These extensions don\u2019t need to see and change information on this site.</div>';
        list.parentNode.insertBefore(scroll, list);
        scroll.appendChild(intro);
        scroll.appendChild(list);
        readManifests().then(function (map) {
          var rows = menu.querySelectorAll(".xm-row");
          var any = false;
          for (var i = 0; i < rows.length; i++) if (hasHostAccess(map[rows[i].getAttribute("data-id")])) any = true;
          if (!any) return;
          var lbl = intro.querySelector(".ep-lbl"), sub = intro.querySelector(".ep-sub");
          if (lbl) lbl.textContent = "Can read and change site data";
          if (sub) sub.textContent = "These extensions can see and change information on the sites you visit.";
        });
      }
      var empty = menu.querySelector(".xm-empty");
      if (empty) empty.classList.add("ep-empty");
      var rows2 = menu.querySelectorAll(".xm-row");
      for (var r = 0; r < rows2.length; r++) {
        var row = rows2[r];
        if (row.dataset.zm === "1") continue;
        row.dataset.zm = "1";
        row.classList.add("ep-item");
        var main = el("div", "ep-main");
        var ic = row.querySelector(".xm-ic");
        var tx = row.querySelector(".xm-text");
        if (ic) main.appendChild(ic);
        if (tx) main.appendChild(tx);
        row.insertBefore(main, row.firstChild);
        var actions = el("div", "ep-actions");
        var id = row.getAttribute("data-id") || "";
        var pin = el("button", "ep-pin" + (pinnedList().indexOf(id) >= 0 ? " on" : ""), svg("pin"));
        pin.type = "button";
        pin.title = pin.classList.contains("on") ? "Unpin" : "Pin to toolbar";
        pin.setAttribute("aria-label", pin.title);
        pin.addEventListener("click", function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          var rid = row.getAttribute("data-id") || "";
          if (typeof window.__syndTogglePin === "function") { try { window.__syndTogglePin(rid); } catch (e) {} }
          else {
            var list2 = pinnedList();
            var i2 = list2.indexOf(rid);
            if (i2 >= 0) list2.splice(i2, 1); else list2.push(rid);
            try { localStorage.setItem("syndicate.pinnedExts", JSON.stringify(list2)); } catch (e) {}
          }
          var on = pinnedList().indexOf(rid) >= 0;
          pin.classList.toggle("on", on);
          pin.title = on ? "Unpin" : "Pin to toolbar";
        });
        var dots = el("button", "ep-dots", svg("dots"));
        dots.type = "button";
        dots.title = "More actions";
        dots.setAttribute("aria-label", "More actions");
        dots.addEventListener("click", function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          try { document.body.click(); } catch (e) {}
          go("syndicate://extensions");
        });
        actions.appendChild(pin);
        actions.appendChild(dots);
        row.appendChild(actions);
      }
    } catch (e) {}
    menuBusy = false;
  }
  function go(url) {
    var u = document.getElementById("urlbar");
    if (!u) return;
    u.value = url;
    u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }

  function inject() {
    decorateExtMenu();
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
