// Round 9 runtime fixes:
// 1. "Site settings" (and Settings > About links) open the right Settings section.
// 2. Replace the removed Stratus page link with the new Ottaplay pool launcher.
(function () {
  "use strict";
  var pending = "";
  function activePage() {
    var p = document.querySelectorAll("#viewport .pane.active .page");
    return p.length ? p[p.length - 1] : null;
  }
  // Catch settings links with a #section. The app router only knows the plain
  // syndicate://settings URL, so strip the hash and select the section later.
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter") return;
    var b = ev.target;
    if (!b || b.id !== "urlbar") return;
    var v = String(b.value || "").trim();
    var m = /^syndicate:\/\/settings(?:#([a-z-]+))?\/?$/i.exec(v);
    if (!m) return;
    if (m[1]) pending = m[1].toLowerCase();
    if (v !== "syndicate://settings") b.value = "syndicate://settings";
  }, true);
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest("[data-si-settings]")) pending = "privacy";
  }, true);
  function applySection() {
    if (!pending) return;
    var p = activePage(); if (!p) return;
    var wrap = p.querySelector(".st-wrap"); if (!wrap) return;
    var nav = wrap.querySelector('.st-nav[data-st="' + pending + '"]');
    if (nav) {
      nav.click();
      try { if (location.hash !== "#" + pending) history.replaceState(null, "", "#" + pending); } catch (e) {}
    }
    pending = "";
  }
  function patchStratus() {
    var cards = document.querySelectorAll('.app-card[data-url*="stratus.html"]');
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      c.setAttribute("data-url", "https://syndicate-proxy.onrender.com/cloud.html");
      var n = c.querySelector(".app-name"); if (n) n.textContent = "Ottaplay Cloud";
      var d = c.querySelector(".app-desc"); if (d) d.textContent = "Cloud gaming with the Ottaplay pool launcher.";
    }
  }
  setInterval(function () {
    try { applySection(); } catch (e) {}
    try { patchStratus(); } catch (e) {}
  }, 150);
})();
