// Search engine icon in the search bars. Click it to switch engine, and use
// the AI Mode button to ask the current text in Syndicate AI.
(function () {
  "use strict";
  var ENGINES = [
    { id: "google", name: "Google", host: "google.com", logo: "g" },
    { id: "ddg", name: "DuckDuckGo", host: "duckduckgo.com" },
    { id: "bing", name: "Bing", host: "bing.com" },
    { id: "brave", name: "Brave Search", host: "brave.com" },
    { id: "yahoo", name: "Yahoo", host: "yahoo.com" },
    { id: "ecosia", name: "Ecosia", host: "ecosia.org" },
    { id: "startpage", name: "Startpage", host: "startpage.com" }
  ];
  function byId(id) {
    for (var i = 0; i < ENGINES.length; i++) if (ENGINES[i].id === id) return ENGINES[i];
    return ENGINES[0];
  }
  function currentId() {
    try {
      var s = JSON.parse(localStorage.getItem("syndicate.settings") || "{}");
      if (s && s.search && byId(s.search).id === s.search) return s.search;
    } catch (e) {}
    return "google";
  }
  function logoHtml(id) {
    if (id === "google") return '<span class="eng-ic eng-google"></span>';
    return '<img class="eng-ic" alt="" src="/api/favicon?u=' + encodeURIComponent(byId(id).host) + '">';
  }
  function setEngine(id) {
    if (byId(id).id !== id) return;
    try {
      var s = JSON.parse(localStorage.getItem("syndicate.settings") || "{}") || {};
      s.search = id;
      localStorage.setItem("syndicate.settings", JSON.stringify(s));
    } catch (e) {}
    try { if (typeof window.__syndSetSearch === "function") window.__syndSetSearch(id); } catch (e) {}
    syncAll();
    closeMenu();
  }

  // ---- engine menu ---------------------------------------------------------
  var menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(anchor) {
    if (menu) { closeMenu(); return; }
    var cur = currentId();
    menu = document.createElement("div");
    menu.className = "eng-menu";
    menu.setAttribute("role", "listbox");
    menu.innerHTML = ENGINES.map(function (e) {
      return '<button class="eng-item' + (e.id === cur ? " on" : "") + '" role="option" data-eng="' + e.id + '">' +
        '<span class="eng-logo">' + logoHtml(e.id) + '</span><span class="eng-name">' + e.name + '</span>' +
        (e.id === cur ? '<svg class="ic eng-check"><use href="#i-check"/></svg>' : "") + '</button>';
    }).join("");
    document.body.appendChild(menu);
    var r = anchor.getBoundingClientRect();
    var mr = menu.getBoundingClientRect();
    var left = Math.max(8, Math.min(r.left, window.innerWidth - mr.width - 8));
    var top = r.bottom + 6;
    if (top + mr.height > window.innerHeight - 8) top = Math.max(8, r.top - mr.height - 6);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
  }
  document.addEventListener("click", function (e) {
    if (!menu) return;
    var item = e.target.closest ? e.target.closest("[data-eng]") : null;
    if (item) { setEngine(item.getAttribute("data-eng")); return; }
    if (!e.target.closest || (!e.target.closest(".eng-menu") && !e.target.closest(".om-eng, .ntp-eng"))) closeMenu();
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  // ---- AI Mode -------------------------------------------------------------
  function aiMode(query) {
    var q = String(query || "").trim();
    try {
      if (q) sessionStorage.setItem("syndicate.ai.query", q);
      else sessionStorage.removeItem("syndicate.ai.query");
    } catch (e) {}
    var u = document.getElementById("urlbar");
    if (!u) return;
    u.value = "syndicate://ai";
    u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  }
  function looksUrl(v) {
    return /^[a-z][a-z0-9+.-]*:/i.test(v) || /^localhost(:\d+)?([\/?#]|$)/i.test(v) || /^[^\s]+\.[a-z]{2,}([\/?#:]\S*)?$/i.test(v);
  }

  // ---- omnibox -------------------------------------------------------------
  var omni = document.getElementById("omnibox");
  if (omni) {
    var engBtn = document.createElement("button");
    engBtn.id = "om-engine";
    engBtn.type = "button";
    engBtn.className = "om-btn om-eng";
    engBtn.title = "Switch search engine";
    engBtn.setAttribute("aria-label", "Search engine");
    omni.insertBefore(engBtn, omni.firstChild);
    var aiBtn = document.createElement("button");
    aiBtn.id = "om-ai";
    aiBtn.type = "button";
    aiBtn.className = "om-btn om-ai";
    aiBtn.title = "AI Mode";
    aiBtn.setAttribute("aria-label", "AI Mode");
    aiBtn.innerHTML = '<svg class="ic"><use href="#i-spark"/></svg>';
    var star = document.getElementById("btn-star");
    if (star && star.parentNode === omni) omni.insertBefore(aiBtn, star); else omni.appendChild(aiBtn);
    var stop = function (e) { e.preventDefault(); e.stopPropagation(); };
    engBtn.addEventListener("pointerdown", stop);
    engBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      openMenu(engBtn);
    });
    aiBtn.addEventListener("pointerdown", stop);
    aiBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var bar = document.getElementById("urlbar");
      var v = bar ? (bar.value || "").trim() : "";
      if (/^syndicate:\/\//i.test(v) || looksUrl(v)) v = "";
      aiMode(v);
    });
  }

  // ---- New Tab search ------------------------------------------------------
  function enhanceNtp() {
    var boxes = document.querySelectorAll("#viewport .pane.active .ntp-search");
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      if (box.querySelector(".ntp-eng")) continue;
      var ai = document.createElement("button");
      ai.type = "button";
      ai.className = "ntp-ai";
      ai.title = "AI Mode";
      ai.setAttribute("aria-label", "AI Mode");
      ai.innerHTML = '<svg class="ic"><use href="#i-spark"/></svg>';
      var eng = document.createElement("button");
      eng.type = "button";
      eng.className = "ntp-eng";
      eng.title = "Switch search engine";
      eng.setAttribute("aria-label", "Search engine");
      box.appendChild(ai);
      box.appendChild(eng);
    }
  }

  // ---- sync ------------------------------------------------------------------
  function syncAll() {
    var id = currentId();
    var e = byId(id);
    var ph = "Search " + e.name + " or type a URL";
    var om = document.getElementById("om-engine");
    if (om) {
      om.innerHTML = logoHtml(id);
      om.title = "Switch search engine: " + e.name;
    }
    var bar = document.getElementById("urlbar");
    if (bar && bar.placeholder !== ph) bar.placeholder = ph;
    var boxes = document.querySelectorAll("#viewport .pane.active .ntp-search, .ntp-search");
    for (var i = 0; i < boxes.length; i++) {
      var eng = boxes[i].querySelector(".ntp-eng");
      if (eng) {
        eng.innerHTML = logoHtml(id);
        eng.title = "Switch search engine: " + e.name;
      }
      var inp = boxes[i].querySelector("input");
      if (inp && inp.placeholder !== ph) inp.placeholder = ph;
    }
    var sel = document.querySelector("#viewport .pane.active select[data-set='search']");
    if (sel && sel.value !== id) sel.value = id;
  }

  window.__syndSearchChanged = syncAll;
  window.__syndEngine = { current: function () { return byId(currentId()); }, logo: logoHtml };

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var eng = t.closest(".ntp-eng");
    if (eng) { e.preventDefault(); e.stopPropagation(); openMenu(eng); return; }
    var ai = t.closest(".ntp-ai");
    if (ai) {
      e.preventDefault();
      e.stopPropagation();
      var box = ai.closest(".ntp-search");
      var inp = box && box.querySelector("input");
      var v = inp ? (inp.value || "").trim() : "";
      aiMode(looksUrl(v) ? "" : v);
    }
  }, true);

  var timer = 0;
  function soon() {
    if (timer) return;
    timer = setTimeout(function () {
      timer = 0;
      enhanceNtp();
      var id = currentId();
      var om = document.getElementById("om-engine");
      if (om && !om.firstChild) syncAll();
      var boxes = document.querySelectorAll(".ntp-search .ntp-eng");
      for (var i = 0; i < boxes.length; i++) if (!boxes[i].firstChild) { syncAll(); break; }
      var sel = document.querySelector("#viewport .pane.active select[data-set='search']");
      if (sel && sel.value !== id) sel.value = id;
    }, 60);
  }
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("focusin", function (e) {
    if (e.target && e.target.id === "urlbar") setTimeout(syncAll, 0);
  }, true);
  syncAll();
  setTimeout(enhanceNtp, 100);
})();
