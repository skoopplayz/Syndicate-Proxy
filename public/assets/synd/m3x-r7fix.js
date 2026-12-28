/* ===== Round 7 fixes: close popups from web content, settings themes, nav capture, polish ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function go(u) {
    var b = document.getElementById("urlbar"); if (!b) return;
    b.focus(); b.value = u;
    b.dispatchEvent(new Event("input", { bubbles: true }));
    b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }
  try {
    if (!document.getElementById("synd-r7fix-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r7fix-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r7fix.css";
      document.head.appendChild(lk);
    }
  } catch (e) {}

  // 1. Left sidebar tabs must stay on the Extensions page (window capture beats the native document handler).
  window.addEventListener("click", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var nav = t.closest(".cp.z-ext .cp-nav[data-zact]"); if (!nav) return;
    var za = nav.getAttribute("data-zact");
    if (za !== "users" && za !== "keys" && za !== "my") return;
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    var cp = nav.closest(".cp.z-ext");
    if (cp && window.__r7ext) window.__r7ext.showTab(cp, za);
  }, true);

  // 2. Native shortcuts / userscripts URLs open as tabs inside Extensions.
  function tabRedirect() {
    var v = (document.getElementById("urlbar") && document.getElementById("urlbar").value || "").trim().replace(/\/$/, "");
    var map = { "syndicate://shortcuts": "keys", "syndicate://userscripts": "users" };
    if (map[v]) {
      var pane = document.querySelector("#viewport .pane.active");
      if (pane && pane.querySelector(".syn-wrap") && !pane.querySelector(".cp.z-ext")) {
        try { sessionStorage.setItem("r7.extTab", map[v]); } catch (e) {}
        go("syndicate://extensions");
        return;
      }
    }
    var want = "";
    try { want = sessionStorage.getItem("r7.extTab") || ""; } catch (e) {}
    if (want) {
      var cp = document.querySelector("#viewport .pane.active .cp.z-ext");
      if (cp && cp.__r7ready && cp.querySelector(".r7-xtabs")) {
        try { sessionStorage.removeItem("r7.extTab"); } catch (e) {}
        var tb = cp.querySelector(".r7-xtab[data-r7tab='" + want + "']");
        if (tb) tb.click();
      }
    }
  }

  // 3. Popups close when you click anywhere else, including inside proxied page frames.
  function closeAll() {
    try {
      qa(".eng-menu").forEach(function (x) { x.remove(); });
      var m = document.getElementById("menu"); if (m && !m.hidden) m.hidden = true;
      var xm = document.getElementById("ext-menu");
      if (xm) {
        var xc = xm.querySelector(".ep-close");
        if (xc) xc.click(); else if (xm.style.display !== "none") xm.style.display = "none";
      }
      var si = document.getElementById("syn-siteinfo"); if (si) si.remove();
      ["syn-back-menu", "syn-pill-menu"].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
      var xp = document.getElementById("ext-popup");
      if (xp && document.body.contains(xp)) {
        var xpc = xp.querySelector(".ep-close, .ext-popup-close, [data-close]");
        if (xpc) xpc.click(); else xp.remove();
      }
      if (window.__synTS && window.__synTS.isOpen()) window.__synTS.close();
    } catch (e) {}
  }
  function attachFrame(f) {
    try {
      var d = f.contentDocument; if (!d) return;
      if (d.__r7out) return;
      d.__r7out = 1;
      d.addEventListener("pointerdown", function () { closeAll(); }, true);
    } catch (e) {}
  }
  function attachFrames() {
    qa("#viewport iframe").forEach(attachFrame);
  }

  // 4. Theme gallery on the native Settings page (Appearance).
  function settingsGallery() {
    var R = window.__r7th; if (!R) return;
    var sec = qa("#viewport .pane.active .st-sec").filter(function (s) { return s.getAttribute("data-stsec") === "appearance"; })[0];
    if (!sec) return;
    var cur = R.get("syndicate.themePreset", "classic");
    var gal = sec.querySelector(".r7-gal");
    if (!gal) {
      var item = sec.querySelector(".st-item.col") || sec.querySelector(".st-card");
      if (!item) return;
      var wrap = document.createElement("div"); wrap.className = "r7-set-themes";
      wrap.innerHTML = '<div class="r7-gal-h">Theme colors</div><div class="r7-gal">' + R.THEMES.map(function (T) {
        return '<button type="button" class="r7-tcard' + (cur === T[0] ? " on" : "") + '" data-r7th="' + T[0] + '" title="' + T[1] + '"><span class="r7-pv" style="--a:' + T[2] + ';--b:' + T[3] + '"><i></i><b></b><u></u></span><span class="r7-tn">' + T[1] + '</span></button>';
      }).join("") + '</div><div class="r7-gal-note">Pick a Chrome-style theme. Light and dark mode each use their own tuned palette.</div>';
      item.appendChild(wrap);
    } else {
      var cards = gal.querySelectorAll(".r7-tcard");
      for (var i = 0; i < cards.length; i++) cards[i].classList.toggle("on", cards[i].getAttribute("data-r7th") === cur);
    }
  }

  // 5. Clean duplicated "Chrome Web Store · Chrome Web Store" in suggestion subtitles.
  function cleanSuggest() {
    qa(".r7-sg-i small").forEach(function (s) {
      if (s.__r7c) return;
      var t = s.textContent || "";
      var n = t.replace(/Chrome Web Store\s*·\s*Chrome Web Store/g, "Chrome Web Store").replace(/\s*·\s*Chrome Web Store\s*$/i, "");
      if (n !== t) { s.textContent = n; s.__r7c = 1; }
    });
  }

  // 6. Blur omnibox/search on Enter so the AI button hides after navigating.
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter") return;
    var t = ev.target; if (!t) return;
    if (t.id === "urlbar" || (t.closest && t.closest(".ntp-search"))) setTimeout(function () { try { t.blur(); } catch (e) {} }, 40);
  }, true);

  function tick() {
    try { tabRedirect(); } catch (e) {}
    try { attachFrames(); } catch (e) {}
    try { settingsGallery(); } catch (e) {}
    try { cleanSuggest(); } catch (e) {}
  }
  setInterval(tick, 260);
  setTimeout(tick, 120);
})();
