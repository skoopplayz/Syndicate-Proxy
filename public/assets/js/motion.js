// Chrome-feel motion: Material ripple on buttons, pop-in for new tabs, and a
// short slide-out before a tab closes, plus omnibox search state and a
// mobile focus guard. Only runs when motion is allowed.
(function () {
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduce) return;

  var RIPPLE = ".tb, .om-btn, .strip-btn, .btn, .mi, .ai-icon-btn, .ai-send, .ai-model-item, .theme-card, .shortcut, .ai-copy, .ai-model-btn, .cp-nav, .cp-btn, .ws-chip, .ws-add, .zai-idea, .zai-model, .ep-pin, .ep-dots, .ep-close, .zapps-tab, .zai-ib";
  document.addEventListener("pointerdown", function (e) {
    var el = e.target && e.target.closest ? e.target.closest(RIPPLE) : null;
    if (!el || el.disabled) return;
    try {
      var r = el.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 1.15;
      var sp = document.createElement("span");
      sp.className = "cr-ripple";
      sp.style.width = sp.style.height = size + "px";
      sp.style.left = (e.clientX - r.left - size / 2) + "px";
      sp.style.top = (e.clientY - r.top - size / 2) + "px";
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.appendChild(sp);
      setTimeout(function () { sp.remove(); }, 480);
    } catch (err) {}
  }, true);

  var seen = {};
  function animateNewTabs() {
    var list = document.querySelectorAll("#tabs .tab[data-id]");
    for (var i = 0; i < list.length; i++) {
      var id = list[i].getAttribute("data-id");
      if (!id || seen[id]) continue;
      seen[id] = 1;
      if (!document.querySelector("#tabs .tab.active") || list[i].classList.contains("active")) {
        list[i].classList.add("cr-tab-in");
        (function (el) { setTimeout(function () { el.classList.remove("cr-tab-in"); }, 260); })(list[i]);
      }
    }
  }
  new MutationObserver(animateNewTabs).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("click", function (e) {
    var x = e.target && e.target.closest ? e.target.closest("#tabs .tab .tclose") : null;
    if (!x) return;
    var tab = x.closest(".tab");
    if (!tab || tab.__crClosing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    tab.__crClosing = true;
    var id = tab.getAttribute("data-id");
    tab.classList.add("cr-tab-out");
    tab.style.pointerEvents = "none";
    setTimeout(function () {
      try {
        // The tab strip can redraw during the slide-out. Click the current close
        // button for this tab id, not the old node that was replaced.
        var cur = id ? document.querySelector('#tabs .tab[data-id="' + id + '"]') : null;
        var btn = cur ? cur.querySelector(".tclose") : null;
        if (btn) btn.click();
      } catch (err) {}
    }, 150);
  }, true);

  setInterval(function () {
    var live = {};
    var list = document.querySelectorAll("#tabs .tab[data-id]");
    for (var i = 0; i < list.length; i++) live[list[i].getAttribute("data-id")] = 1;
    for (var k in seen) if (!live[k]) delete seen[k];
  }, 4000);

  // Search vs URL state: show the search engine icon in the omnibox while the
  // text is a search (or empty), and the site controls when it is an address.
  // Event driven: no polling.
  function looksUrl(v) {
    return /^[a-z][a-z0-9+.-]*:/i.test(v) || /^localhost(:\d+)?([\/?#]|$)/i.test(v) || /^[^\s]+\.[a-z]{2,}([\/?#:]\S*)?$/i.test(v);
  }
  var omni = document.getElementById("omnibox");
  var bar = document.getElementById("urlbar");
  function syncOmni() {
    if (!omni || !bar) return;
    var v = (bar.value || "").trim();
    var internal = /^syndicate:\/\//i.test(v);
    omni.classList.toggle("cr-search", !v || !looksUrl(v) || internal);
  }
  if (omni && bar) {
    bar.addEventListener("input", syncOmni);
    bar.addEventListener("focus", syncOmni);
    bar.addEventListener("blur", function () { setTimeout(syncOmni, 0); });
    document.addEventListener("click", function () { setTimeout(syncOmni, 0); }, true);
    document.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === "Escape") setTimeout(syncOmni, 0); }, true);
    document.addEventListener("synd:nav", syncOmni);
    try {
      var titleEl = document.querySelector("title");
      if (titleEl) new MutationObserver(syncOmni).observe(titleEl, { childList: true, characterData: true, subtree: true });
    } catch (e) {}
    syncOmni();
  }

  // Loading bar: a thin M3 progress indicator shows while a web tab loads.
  (function () {
    var frame = document.getElementById("frame");
    var viewport = document.getElementById("viewport");
    var tabsHost = document.getElementById("tabs");
    if (!frame || !viewport || !tabsHost) return;
    var bar = document.createElement("div");
    bar.id = "cr-progress";
    frame.appendChild(bar);
    function place() {
      var top = viewport.getBoundingClientRect().top - frame.getBoundingClientRect().top;
      bar.style.top = Math.max(0, Math.round(top)) + "px";
    }
    function syncBusy() {
      var busy = !!document.querySelector("#tabs .tab.loading");
      bar.classList.toggle("on", busy);
      frame.classList.toggle("cr-busy", busy);
      place();
    }
    new MutationObserver(syncBusy).observe(tabsHost, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", place);
    syncBusy();
  })();

  // Mobile: keep the page still when a search field gets focus.
  document.addEventListener("focusin", function (ev) {
    var t = ev.target;
    if (!t || !t.matches) return;
    if (!t.matches("#urlbar, .ntp-search input, .searchbox input")) return;
    try { window.scrollTo(0, 0); } catch (e) {}
    setTimeout(function () { try { window.scrollTo(0, 0); } catch (e) {} }, 80);
  }, true);
})();
