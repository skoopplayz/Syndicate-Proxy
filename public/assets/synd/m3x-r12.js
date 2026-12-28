/* Round 12: one Syndicate icon everywhere, Chrome-style suggestions, polished
   AI side panel, Search Tabs favicons and live settings (no page refresh). */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var ICON = "/assets/icons/syndicate.svg";
  ["m3x-r12.css", "m3x-r12ui.css", "m3x-r12set.css", "m3x-r12set2.css"].forEach(function (f) {
    var h = "/assets/synd/" + f;
    if (document.querySelector('link[href="' + h + '"]')) return;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = h;
    (document.head || document.documentElement).appendChild(l);
  });
  function logoImg(cls) { return '<img class="' + (cls || "syn-logo") + '" src="' + ICON + '" alt="" aria-hidden="true">'; }

  // 1. One favicon for the whole app.
  function favicon() {
    var have = q('link[rel="icon"][data-syn-one]');
    if (have && have.getAttribute("href") === ICON) return;
    qa('link[rel~="icon"]').forEach(function (x) { x.remove(); });
    var lk = document.createElement("link");
    lk.rel = "icon"; lk.type = "image/svg+xml"; lk.href = ICON; lk.setAttribute("data-syn-one", "1");
    document.head.appendChild(lk);
    var at = q('link[rel="apple-touch-icon"]'); if (at) at.setAttribute("href", "/assets/icons/icon-192.png");
  }

  // 2. One mark in tabs, system pages, Games, Cloud and the install banner.
  function brandTabs() {
    qa("#tabs .tab .favicon").forEach(function (f) {
      if (f.querySelector("img.fav-img") || f.querySelector("img.syn-tab-logo")) return;
      if (f.querySelector("svg")) f.innerHTML = logoImg("syn-tab-logo");
    });
  }
  function brandPages() {
    qa(".r10-logo").forEach(function (x) { if (!x.querySelector("img.syn-logo")) x.innerHTML = logoImg("syn-logo"); });
    qa(".brand-ic svg, .lb-mark svg").forEach(function (sv) {
      var img = document.createElement("img"); img.className = "syn-logo"; img.src = ICON; img.alt = ""; img.setAttribute("data-synd-logo", "1");
      sv.replaceWith(img);
    });
    qa(".si-logo svg").forEach(function (sv) { sv.outerHTML = logoImg("syn-logo si-logo-img"); });
    qa("svg.r8-ai-logo").forEach(function (sv) { sv.outerHTML = logoImg("syn-logo r8-ai-logo-img"); });
  }

  // 3. Site settings: Zodiac layout with current Ramjet wording.
  function fixSiteInfo() {
    var si = document.getElementById("syn-siteinfo"); if (!si) return;
    var w = document.createTreeWalker(si, NodeFilter.SHOW_TEXT, null), n, dirty = false;
    while ((n = w.nextNode())) {
      var v = n.nodeValue;
      if (v && v.indexOf("Scramjet") >= 0) { n.nodeValue = v.replace(/Scramjet \+ Wisp/g, "Ramjet + Wisp").replace(/Scramjet/g, "Ramjet"); dirty = true; }
    }
    return dirty;
  }

  // 4. AI Mode opens the same Zodiac side panel (#syn-side) as the old menu.
  function openAi(text) {
    var msg = String(text == null ? "" : text).trim();
    try { if (window.__synSuggest && window.__synSuggest.close) window.__synSuggest.close(); } catch (e) {}
    if (!window.SyndSide) { document.dispatchEvent(new CustomEvent("synd:toggle-side")); return; }
    var side = document.getElementById("syn-side");
    if (!side || !side.classList.contains("open")) {
      try { window.SyndSide.toggle(true); } catch (e) { document.dispatchEvent(new CustomEvent("synd:toggle-side")); }
    }
    if (msg) {
      var ta = q("#side-form textarea"); if (ta) { ta.value = msg; ta.dispatchEvent(new Event("input", { bubbles: true })); }
      setTimeout(function () { try { window.SyndSide.send(msg); } catch (e) {} }, 90);
    } else {
      setTimeout(function () { var t = q("#side-form textarea"); if (t) { try { t.focus(); } catch (e) {} } }, 160);
    }
  }
  window.__synOpenAi = openAi;
  function isUrl(v) { return /^[a-z][a-z0-9+.-]*:/i.test(v) || /^localhost(:\d+)?([\/?#]|$)/i.test(v) || /^[^\s]+\.[a-z]{2,}([\/?#:]\S*)?$/i.test(v); }

  // 5. Escape closes Site settings, like other browser popups.
  window.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var si = document.getElementById("syn-siteinfo"); if (si) { si.remove(); ev.stopPropagation(); }
  }, true);

  // 6. Settings: change startup option in place instead of clearing the page.
  window.addEventListener("click", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var st = t.closest("[data-st-startup]");
    if (st) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      var wrap = st.closest(".st-wrap"); if (!wrap) return;
      try { localStorage.setItem("syndicate.startup", JSON.stringify(st.getAttribute("data-st-startup"))); } catch (e) {}
      qa("[data-st-startup]", wrap).forEach(function (b) { b.classList.toggle("on", b === st); b.setAttribute("aria-pressed", b === st ? "true" : "false"); });
      return;
    }
    var ai = t.closest("#om-ai, .ntp-ai");
    if (ai) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      var v = "";
      if (ai.classList.contains("ntp-ai")) {
        var box = ai.closest(".ntp-search"), inp = box && box.querySelector("input");
        v = inp ? (inp.value || "").trim() : "";
      } else {
        var bar = document.getElementById("urlbar"); v = bar ? (bar.value || "").trim() : "";
      }
      if (isUrl(v) || /^syndicate:\/\//i.test(v)) v = "";
      openAi(v); return;
    }
    var mi = t.closest('#menu [data-m3="ai"]');
    if (mi) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      var m = document.getElementById("menu"); if (m) m.hidden = true;
      openAi(""); return;
    }
    var sc = t.closest('.ntp [data-url="syndicate://ai"]');
    if (sc) { ev.preventDefault(); ev.stopImmediatePropagation(); openAi(""); return; }
  }, true);

  // 6. Keep the DOM in sync with the brand mark and popup text, without polling.
  var queued = false;
  function sync() {
    queued = false;
    try { favicon(); } catch (e) {}
    try { brandTabs(); } catch (e) {}
    try { brandPages(); } catch (e) {}
    try { fixSiteInfo(); } catch (e) {}
  }
  function soon() { if (queued) return; queued = true; requestAnimationFrame(sync); }
  try {
    new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  document.addEventListener("click", function () { setTimeout(soon, 0); }, true);
  setTimeout(sync, 200); setTimeout(sync, 900);
})();
