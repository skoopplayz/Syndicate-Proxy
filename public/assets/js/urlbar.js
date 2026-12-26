// Chromium-style address bar on the New Tab page: no URL shown, placeholder instead.
// Placeholder follows the search engine chosen in Settings.
(function () {
  "use strict";
  var ENGINES = { ddg: "DuckDuckGo", google: "Google", bing: "Bing" };
  var NEW_TAB = { "syndicate://newtab": 1, "syndicate://newtab/": 1 };
  var lastPlaceholder = "";

  function engineName() {
    try {
      var s = JSON.parse(localStorage.getItem("syndicate.settings") || "{}");
      return ENGINES[(s && s.search) || "ddg"] || "DuckDuckGo";
    } catch (e) { return "DuckDuckGo"; }
  }
  function placeholder() { return "Search " + engineName() + " or Type a URL"; }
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
  }

  setInterval(sync, 80);
  document.addEventListener("focusout", function (e) {
    if (e.target && e.target.id === "urlbar") setTimeout(sync, 0);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && e.target && e.target.id === "urlbar") setTimeout(sync, 0);
  }, true);
  sync();
})();
