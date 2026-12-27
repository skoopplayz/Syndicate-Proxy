/* ===== Round 5a: Zodiac AI Mode pill (only when typing), Customize sidebar theme/accent sync ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var PILL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0" aria-hidden="true"><circle cx="10" cy="13" r="6"></circle><path d="M14.5 17.5L20 23"></path><path d="M17.2 1.5c.4 2.6 1.4 3.6 4 4-2.6.4-3.6 1.4-4 4-.4-2.6-1.4-3.6-4-4 2.6-.4 3.6-1.4 4-4z" fill="currentColor" stroke="none"></path></svg>';
  function looksUrl(v) {
    return /^[a-z][a-z0-9+.-]*:/i.test(v) || /^localhost(:\d+)?([\/?#]|$)/i.test(v) || /^[^\s]+\.[a-z]{2,}([\/?#:]\S*)?$/i.test(v);
  }
  function aiPill() {
    var om = q("#omnibox"), ai = document.getElementById("om-ai");
    if (!om || !ai) return;
    if (!ai.getAttribute("data-zpill")) {
      ai.setAttribute("data-zpill", "1");
      ai.classList.add("aimode-pill");
      ai.innerHTML = PILL + "<span>AI Mode</span>";
      ai.title = "AI Mode";
      ai.setAttribute("aria-label", "AI Mode");
    }
    var bar = document.getElementById("urlbar");
    var v = bar ? (bar.value || "").trim() : "";
    var on = !!v && !looksUrl(v);
    if (om.classList.contains("aimode-on") !== on) om.classList.toggle("aimode-on", on);
  }
  function getSet() { try { return JSON.parse(localStorage.getItem("syndicate.settings") || "{}") || {}; } catch (e) { return {}; } }
  function sidebar() {
    var side = q(".ntp-side"); if (!side) return;
    qa(".sp-card", side).forEach(function (c) {
      var h = c.querySelector("h2");
      if (h && /^Toolbar$/i.test((h.textContent || "").trim())) c.remove();
    });
  }
  function syncLook() {
    var root = document.documentElement;
    var s = getSet();
    if (s.theme === "device") {
      var real = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      if (root.getAttribute("data-theme") !== real && !root.classList.contains("incognito")) {
        root.setAttribute("data-theme", real); root.style.colorScheme = real;
      }
    }
    var acc = null;
    try { acc = localStorage.getItem("syndicate.accent"); } catch (e) {}
    if (acc && acc !== "#0b57d0") {
      if (root.style.getPropertyValue("--cr-primary") !== acc) root.style.setProperty("--cr-primary", acc);
    } else if (root.style.getPropertyValue("--cr-primary")) {
      root.style.removeProperty("--cr-primary");
    }
    var side = q(".ntp-side");
    if (side) {
      var cur = s.theme || "light";
      qa(".cz-seg button", side).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-th") === cur); });
      var a = acc || "#0b57d0";
      qa(".sp-color", side).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-acc") === a); });
    }
  }
  function footFix() {
    var ft = false; try { ft = localStorage.getItem("syndicate.ntpHideFoot") === "1"; } catch (e) {}
    var want = ft ? "none" : "flex";
    qa(".ntp .ntp-foot").forEach(function (e) { if (e.style.display !== want) e.style.display = want; });
  }
  function dockEdit() {
    var eds = qa(".ntp-edit");
    if (!q(".ntp")) { eds.forEach(function (b) { b.remove(); }); return; }
    if (!eds.length) return;
    var keep = eds[0];
    if (keep.parentElement !== document.body) document.body.appendChild(keep);
    for (var i = 1; i < eds.length; i++) eds[i].remove();
  }
  function tick() {
    try { aiPill(); } catch (e) {}
    try { sidebar(); } catch (e) {}
    try { syncLook(); } catch (e) {}
    try { dockEdit(); } catch (e) {}
    try { footFix(); } catch (e) {}
  }
  setInterval(tick, 200);
  setTimeout(tick, 150);
})();
