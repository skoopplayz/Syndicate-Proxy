// Chromium-style address bar tweaks:
// - New Tab page: no URL shown, placeholder instead. The placeholder follows the search engine in Settings.
// - GM Shelf games: the bar shows the game name instead of the /gm/ file link.
(function () {
  "use strict";
  var ENGINES = { google: "Google", ddg: "DuckDuckGo", bing: "Bing", brave: "Brave Search", yahoo: "Yahoo", ecosia: "Ecosia", startpage: "Startpage" };
  var NEW_TAB = { "syndicate://newtab": 1, "syndicate://newtab/": 1 };
  var lastPlaceholder = "";

  // ---- GM Shelf game names ----
  var gameNames = Object.create(null); // "/gm/<repo>/<path>" -> game name
  var catalogAsked = false;
  var shown = { tab: "", url: "", name: "" }; // the game link and name the bar is showing

  function loadCatalog() {
    if (catalogAsked) return;
    catalogAsked = true;
    fetch("/api/gmshelf").then(function (r) { return r.json(); }).then(function (d) {
      var list = (d && d.games) || [];
      list.forEach(function (g) {
        var u = String((g && g.url) || "").split("?")[0];
        if (u.indexOf("/gm/") === 0 && g.name) gameNames[u] = String(g.name);
      });
    }).catch(function () { catalogAsked = false; });
  }
  function gmPath(u) {
    var m = /^(?:https?:\/\/[^/]+)?(\/gm\/[^?#]+)/.exec(String(u || ""));
    return m ? m[1] : "";
  }
  // A game is addressed internally as syndicate://gmshelf?u=<game link>.
  var GM_RE = /^syndicate:\/\/gmshelf\?(?:.*&)?u=([^&]+)/i;
  function gmAbs(u) {
    u = String(u || "").trim();
    var m = GM_RE.exec(u);
    if (m) { try { u = decodeURIComponent(m[1]); } catch (e) { return ""; } }
    return gmPath(u) ? u.split("#")[0] : "";
  }
  function slugName(p) {
    var parts = p.split("/").filter(Boolean);
    var seg = parts.pop() || "";
    if (/^index(\.html?)?$/i.test(seg)) seg = parts.pop() || "";
    try { seg = decodeURIComponent(seg); } catch (e) {}
    seg = seg.replace(/\.html?$/i, "").replace(/[-_]+/g, " ").trim();
    return seg ? seg.charAt(0).toUpperCase() + seg.slice(1) : "Game";
  }
  function activeTabId() {
    var p = document.querySelector("#viewport .pane.active");
    return (p && p.getAttribute("data-tab")) || "";
  }
  function syncGame(bar) {
    var tab = activeTabId();
    var val = (bar.value || "").trim();
    var focused = document.activeElement === bar;
    // A new value in the bar (new game, new page, or typed text) replaces the old state.
    if (!shown.name || shown.tab !== tab || (val !== shown.name && val !== shown.url)) {
      var abs = gmAbs(val);
      var p0 = gmPath(abs);
      shown = { tab: tab, url: abs || val, name: p0 ? (gameNames[p0] || slugName(p0)) : "" };
    }
    if (!shown.name) { bar.removeAttribute("title"); bar.removeAttribute("data-game-url"); return; }
    var p = gmPath(shown.url);
    if (p) {
      loadCatalog();
      if (gameNames[p]) shown.name = gameNames[p];
    }
    if (focused) {
      // Let the user see, copy and edit the real link while the bar has focus.
      if (val === shown.name && shown.url) {
        bar.value = shown.url;
        try { bar.setSelectionRange(0, bar.value.length); } catch (e) {}
      }
      return;
    }
    if (val !== shown.name) bar.value = shown.name;
    bar.title = shown.url;
    bar.setAttribute("data-game-url", shown.url);
  }

  function engineName() {
    try {
      var s = JSON.parse(localStorage.getItem("syndicate.settings") || "{}");
      return ENGINES[(s && s.search) || "google"] || "Google";
    } catch (e) { return "Google"; }
  }
  function placeholder() { return "Search " + engineName() + " or type a URL"; }
  function onNewTab() {
    return !!document.querySelector("#viewport .pane.active .ntp");
  }
  function sync() {
    var bar = document.getElementById("urlbar");
    if (!bar) return;
    var ph = placeholder();
    if (ph !== lastPlaceholder) { lastPlaceholder = ph; bar.placeholder = ph; }
    // Hide the internal new-tab URL unless the user is editing the bar.
    if (onNewTab() && NEW_TAB[(bar.value || "").trim()] && document.activeElement !== bar) {
      bar.value = "";
    }
    var ntpInput = document.querySelector("#viewport .pane.active .ntp-search input");
    if (ntpInput && ntpInput.placeholder !== ph) ntpInput.placeholder = ph;
    syncGame(bar);
  }

  // A typed or pasted game link opens through the internal game address.
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || !e.target || e.target.id !== "urlbar") return;
    var abs = gmAbs(e.target.value);
    if (abs) e.target.value = "syndicate://gmshelf?u=" + encodeURIComponent(abs);
  }, true);

  // Event driven (no polling): focus, typing, clicks, keys and tab changes.
  document.addEventListener("focusin", function (e) {
    if (e.target && (e.target.id === "urlbar" || e.target.closest && e.target.closest(".ntp-search"))) setTimeout(sync, 0);
  }, true);
  document.addEventListener("focusout", function (e) {
    if (e.target && e.target.id === "urlbar") setTimeout(sync, 0);
  }, true);
  document.addEventListener("input", function (e) {
    if (e.target && (e.target.id === "urlbar" || e.target.closest && e.target.closest(".ntp-search"))) setTimeout(sync, 0);
  }, true);
  document.addEventListener("click", function () { setTimeout(sync, 0); }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Enter") setTimeout(sync, 0);
  }, true);
  document.addEventListener("synd:nav", sync);
  try {
    var titleEl = document.querySelector("title");
    if (titleEl) new MutationObserver(sync).observe(titleEl, { childList: true, characterData: true, subtree: true });
  } catch (e) {}
  sync();
})();
