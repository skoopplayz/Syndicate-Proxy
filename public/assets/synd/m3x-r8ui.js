/* ===== Round 8 UI fixes: stable theme accent, new page-settings tune icon, flush suggestions ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  try {
    if (!document.getElementById("synd-r8-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r8-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r8.css";
      (document.head || document.documentElement).appendChild(lk);
    }
  } catch (e) {}
  var TUNE = '<svg class="ic r6-tune r7-tune r8-tune" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="8" r="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M11.5 8H20M4 16h8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="17" cy="16" r="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  var ACC = {
    classic: ["#0b57d0", "#a8c7fa"], ocean: ["#007b83", "#4dd0e1"], forest: ["#146c2e", "#81c995"], moss: ["#33691e", "#aed581"],
    rose: ["#b3261e", "#f6aea9"], sunset: ["#c25e00", "#fdd663"], amber: ["#8f5e00", "#fdd663"], coral: ["#b03a2e", "#f6aea9"],
    sand: ["#7a5c2e", "#e8c88a"], slate: ["#37474f", "#b0bec5"], graphite: ["#3c4043", "#9aa0a6"], midnight: ["#1a73e8", "#8ab4f8"],
    deepsea: ["#004d66", "#4fc3f7"], mint: ["#00796b", "#80cbc4"], sage: ["#4b6b3c", "#a5d6a7"], sky: ["#0277bd", "#81d4fa"],
    harbor: ["#2c5282", "#90cdf4"], clay: ["#8d4b2c", "#e6b89c"], ember: ["#a63c06", "#f9ab76"], berry: ["#9c1c4d", "#f48fb1"],
    storm: ["#455a64", "#b0bec5"], lemon: ["#7a6b00", "#fff176"], lime: ["#3f7d00", "#aed581"], steel: ["#546e7a", "#cfd8dc"]
  };
  function onColor(hex) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return "#fff";
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.68 ? "#062e6f" : "#ffffff";
  }
  var lastAcc = "";
  function syncAccent() {
    var root = document.documentElement;
    var theme = root.getAttribute("data-syn-theme") || "classic";
    var mode = root.getAttribute("data-syn-mode") || (root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    var a = null;
    try { a = localStorage.getItem("syndicate.accent"); } catch (e) {}
    if (!a) { var t = ACC[theme] || ACC.classic; a = mode === "dark" ? t[1] : t[0]; }
    if (a !== lastAcc) {
      lastAcc = a;
      root.style.setProperty("--r8-primary", a);
      root.style.setProperty("--r8-on-primary", onColor(a));
    }
  }
  function tune() {
    var ctl = document.getElementById("site-ctl");
    if (ctl) {
      var sv = ctl.querySelector("svg");
      if (!sv || !sv.classList.contains("r8-tune")) {
        ctl.innerHTML = TUNE;
        ctl.classList.remove("lock-ok", "lock-bad");
      }
    }
    var head = q("#syn-siteinfo .si-head .si-ic");
    if (head && !head.querySelector(".r8-tune")) { head.innerHTML = TUNE; }
    var pop = q("#site-info .si-head");
    if (pop) {
      var ps = pop.querySelector("svg");
      if (ps && !ps.classList.contains("r8-tune")) ps.outerHTML = TUNE;
    }
  }
  function flush() {
    var box = document.getElementById("cr-suggest");
    var om = document.getElementById("omnibox");
    if (!box || !om || box.hidden || box.dataset.sgMode) return;
    var r = om.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (!r.width || !b.width) return;
    box.style.left = Math.round(r.left) + "px";
    box.style.top = Math.round(r.bottom - 2) + "px";
    box.style.width = Math.round(r.width) + "px";
    box.style.marginTop = "0px";
  }
  function aiPill() {
    var ai = document.getElementById("om-ai");
    if (!ai) return;
    if (ai.dataset.synPill === "1") return;
    ai.dataset.synPill = "1";
    ai.style.setProperty("background", "rgb(0,74,119)", "important");
    ai.style.setProperty("color", "rgb(194,231,255)", "important");
    for (var i = 0; i < ai.children.length; i++) ai.children[i].style.setProperty("color", "rgb(194,231,255)", "important");
  }
  function tick() {
    try { syncAccent(); } catch (e) {}
    try { tune(); } catch (e) {}
    try { flush(); } catch (e) {}
    try { aiPill(); } catch (e) {}
  }
  setInterval(tick, 140);
  setTimeout(tick, 30);
  document.addEventListener("click", function () { setTimeout(tick, 30); setTimeout(tick, 140); }, true);
  window.__r8tune = TUNE;
})();
