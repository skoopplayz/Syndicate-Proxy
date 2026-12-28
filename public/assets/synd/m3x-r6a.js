/* ===== Round 6a: favicon, tune icon, engine slot, menu reliability ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var TUNE = '<svg class="ic r6-tune" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" fill="currentColor"/></svg>';

  // 1. The website (browser tab) favicon: Syndicate mark.
  if (!q('link[rel="icon"][data-syn-fav]')) {
    var lk = document.createElement("link"); lk.rel = "icon"; lk.type = "image/svg+xml"; lk.setAttribute("data-syn-fav", "1");
    lk.href = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#ffffff"/><circle cx="24" cy="24" r="15" fill="none" stroke="#e2554d" stroke-width="6" stroke-dasharray="70 24" stroke-linecap="round"/><circle cx="24" cy="24" r="5.4" fill="#e2554d"/></svg>');
    qa('link[rel~="icon"]').forEach(function (x) { x.remove(); });
    document.head.appendChild(lk);
  }

  // 2. Site controls icon: Material "tune" (never the lock).
  function tune() {
    var b = document.getElementById("site-ctl");
    if (b && !b.querySelector(".r6-tune")) { b.innerHTML = TUNE; b.title = "Site controls"; b.classList.remove("lock-ok", "lock-bad"); }
    var si = document.getElementById("site-info");
    if (si) { var u = si.querySelector(".si-head use"); if (u && u.getAttribute("href") === "#i-lock") u.setAttribute("href", "#i-tune"); }
  }
  try { var b0 = document.getElementById("site-ctl"); if (b0) new MutationObserver(tune).observe(b0, { childList: true }); } catch (e) {}

  // 3. Omnibox slot: engine logo on New Tab / search-engine result pages, tune elsewhere.
  var ENG_HOST = /^(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.brave\.com|yahoo\.com|ecosia\.org|startpage\.com|qwant\.com|yandex\.[a-z]+|baidu\.com)$/i;
  function slot() {
    var om = document.getElementById("omnibox"); if (!om) return;
    var bar = document.getElementById("urlbar"); var v = bar ? (bar.value || "").trim() : "";
    var ntp = !!(q("#viewport .pane.active .ntp") || q(".pane.active .ntp"));
    var host = "";
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) { try { host = new URL(v).hostname.replace(/^www\./, ""); } catch (e) {} }
    var isEng = !!host && ENG_HOST.test(host) && (/\/(search|web|html)\b/i.test(v) || !/google\./i.test(host));
    var on = ntp || isEng;
    if (om.classList.contains("r6-eng") !== on) om.classList.toggle("r6-eng", on);
  }

  // 4. Menus and popups: reliable 3-dot menu, outside-click close, favicons in Search Tabs.
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains("ts-fav") && !t.getAttribute("data-fb")) { t.setAttribute("data-fb", "1"); t.src = "/assets/icons/icon-192.png"; }
  }, true);
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var m = document.getElementById("menu"); if (m && !m.hidden) m.hidden = true;
    if (window.__synTS && window.__synTS.isOpen()) window.__synTS.close();
  }, true);
  document.addEventListener("mousedown", function (ev) {
    if (!(window.__synTS && window.__synTS.isOpen())) return;
    var t = ev.target;
    if (t && t.closest && (t.closest("#tab-search") || t.closest("#tab-search-btn") || t.closest("#tabs") || t.closest("#newtab") || t.closest("#tabstrip"))) return;
    window.__synTS.close();
  }, true);
  document.addEventListener("input", function (ev) {
    var t = ev.target; if (!t) return;
    if (t.id === "urlbar" && window.__synTS && window.__synTS.isOpen()) window.__synTS.close();
    if (t.closest && t.closest(".ntp-search")) { var sb = q("#cr-suggest"); if (sb) sb.remove(); }
  }, true);
  function menuBtn() {
    var b = document.getElementById("btn-menu");
    if (!b || b.__r6) return;
    b.__r6 = 1;
    b.addEventListener("click", function (ev) {
      var tbr = document.getElementById("toolbar");
      if (tbr) { var btm = Math.round(tbr.getBoundingClientRect().bottom) + "px"; if (document.documentElement.style.getPropertyValue("--r6-tb") !== btm) document.documentElement.style.setProperty("--r6-tb", btm); }
      var m = document.getElementById("menu");
      if (m && !m.hidden) { ev.preventDefault(); ev.stopImmediatePropagation(); m.hidden = true; }
    }, true);
  }
  function tick() {
    try { tune(); } catch (e) {}
    try { slot(); } catch (e) {}
    try { menuBtn(); } catch (e) {}
    try {
      var tb = document.getElementById("toolbar");
      var btm = tb ? Math.round(tb.getBoundingClientRect().bottom) : 86;
      var px = btm + "px";
      if (document.documentElement.style.getPropertyValue("--r6-tb") !== px) document.documentElement.style.setProperty("--r6-tb", px);
      var m = document.getElementById("menu");
      if (m && !m.hidden) {
        m.style.setProperty("top", (btm + 6) + "px", "important");
        m.style.setProperty("right", "10px", "important");
      }
    } catch (e) {}
  }
  setInterval(tick, 220);
  setTimeout(tick, 140);
})();
