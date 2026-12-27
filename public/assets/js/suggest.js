// Syndicate search suggestions, in the Zodiac style: the first row is the
// search action ("<query> - Google Search"), the next rows are autocomplete
// hits with the typed part plain and the rest bold. Autocomplete comes from
// /api/suggest.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var sg = { box: null, input: null, anchor: null, items: [], sel: 0, typed: "", reqId: 0, timer: 0, bound: [] };
  function engine() {
    if (window.__syndEngine && window.__syndEngine.current) return window.__syndEngine.current();
    return { id: "google", name: "Google" };
  }
  function engineLogo(id) {
    if (window.__syndEngine && window.__syndEngine.logo) return window.__syndEngine.logo(id);
    return '<span class="eng-ic eng-google"></span>';
  }
  function searchIcon() { return '<svg class="ic"><use href="#i-search"/></svg>'; }
  function closeSuggest() {
    if (sg.box) { sg.box.remove(); sg.box = null; }
    sg.items = []; sg.sel = 0;
  }
  function placeSuggest() {
    if (!sg.box || !sg.anchor) return;
    var r = sg.anchor.getBoundingClientRect();
    sg.box.style.left = r.left + "px";
    sg.box.style.top = (r.bottom - 1) + "px";
    sg.box.style.width = r.width + "px";
  }
  function drawSuggest() {
    if (!sg.box) return;
    if (!sg.items.length) { closeSuggest(); return; }
    var t = (sg.typed || "").trim();
    sg.box.innerHTML = sg.items.map(function (it, i) {
      var icon, html;
      if (it.first) {
        icon = engineLogo(it.engine);
        html = esc(t) + "<em> - " + esc(it.label) + " Search</em>";
      } else {
        icon = searchIcon();
        var low = it.text.toLowerCase(), tl = t.toLowerCase();
        if (tl && low.indexOf(tl) === 0) html = esc(it.text.slice(0, t.length)) + "<b>" + esc(it.text.slice(t.length)) + "</b>";
        else if (tl && low.indexOf(tl) > 0) {
          var k = low.indexOf(tl);
          html = esc(it.text.slice(0, k)) + "<b>" + esc(it.text.slice(k, k + t.length)) + "</b>" + esc(it.text.slice(k + t.length));
        } else html = "<b>" + esc(it.text) + "</b>";
      }
      return '<div class="sg-row' + (i === sg.sel ? " sel" : "") + '" data-sg="' + i + '" role="option">' +
        '<span class="oi-ic">' + icon + '</span><span class="sg-t oi-t">' + html + "</span></div>";
    }).join("");
    placeSuggest();
  }
  function looksLikeUrl(v) {
    return /^[a-z][a-z0-9+.-]*:\/\//i.test(v) || /^(about|data|javascript|mailto|file):/i.test(v) || /^localhost(:\d+)?([\/?#]|$)/i.test(v) || /^[^\s]+\.[a-z]{2,}([\/?#:]\S*)?$/i.test(v);
  }
  function ensureBox() {
    if (sg.box) return;
    sg.box = document.createElement("div");
    sg.box.id = "cr-suggest";
    sg.box.className = "sg-box";
    sg.box.setAttribute("role", "listbox");
    sg.box.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
    sg.box.addEventListener("click", function (ev) {
      var row = ev.target.closest ? ev.target.closest("[data-sg]") : null;
      if (!row) return;
      pickSuggest(Number(row.getAttribute("data-sg")));
    });
    document.body.appendChild(sg.box);
  }
  function requestSuggest(v) {
    var id = ++sg.reqId;
    var q = v.trim();
    if (!q || looksLikeUrl(q)) { closeSuggest(); return; }
    ensureBox();
    sg.items = [{ first: true, engine: engine().id, label: engine().name, text: q }];
    sg.sel = 0;
    drawSuggest();
    fetch("/api/suggest?q=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
      if (id !== sg.reqId) return;
      if (!sg.input || (sg.input.value || "").trim() !== q) return;
      var list = (j && j.suggestions) || [];
      if (!Array.isArray(list)) list = [];
      var out = [{ first: true, engine: engine().id, label: engine().name, text: q }];
      for (var i = 0; i < list.length && out.length < 8; i++) {
        if (!list[i] || list[i] === q) continue;
        if (out.some(function (o) { return o.text === list[i]; })) continue;
        out.push({ text: list[i] });
      }
      sg.items = out;
      sg.sel = 0;
      ensureBox();
      drawSuggest();
    }).catch(function () {});
  }
  function pickSuggest(i) {
    if (i < 0 || i >= sg.items.length) return;
    var input = sg.input;
    if (!input) return;
    var it = sg.items[i];
    input.value = it.first ? sg.typed.trim() : it.text;
    closeSuggest();
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  }
  function onInput() {
    var v = sg.input ? sg.input.value : "";
    sg.typed = v;
    sg.sel = 0;
    clearTimeout(sg.timer);
    requestSuggest(v);
  }
  function onKey(ev) {
    if (!sg.box) return;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      if (sg.sel < sg.items.length - 1) sg.sel += 1;
      drawSuggest();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      if (sg.sel > 0) sg.sel -= 1;
      drawSuggest();
    } else if (ev.key === "Enter") {
      if (sg.sel > 0 && sg.items[sg.sel]) sg.input.value = sg.items[sg.sel].text;
      closeSuggest();
    } else if (ev.key === "Escape") {
      closeSuggest();
    } else if (ev.key === "Tab" && sg.items[sg.sel]) {
      ev.preventDefault();
      ev.stopPropagation();
      sg.input.value = sg.items[sg.sel].first ? sg.typed.trim() : sg.items[sg.sel].text;
      closeSuggest();
    }
  }
  function onBlur() {
    setTimeout(function () {
      if (document.activeElement !== sg.input && !(sg.box && sg.box.matches(":hover"))) closeSuggest();
    }, 140);
  }
  function bindSuggest(input, anchor, mode) {
    if (!input || input.__syndSuggest) return;
    input.__syndSuggest = true;
    input.setAttribute("autocomplete", "off");
    var activate = function () { sg.input = input; sg.anchor = anchor; sg.mode = mode; sg.typed = input.value || ""; };
    input.addEventListener("input", function () { activate(); onInput(); });
    input.addEventListener("keydown", function (ev) { if (sg.input === input) onKey(ev); }, true);
    input.addEventListener("blur", onBlur);
    input.addEventListener("focus", function () { activate(); });
  }
  document.addEventListener("focusin", function (ev) {
    var t = ev.target;
    if (!t || !t.tagName) return;
    if (t.id === "urlbar") {
      var wrap = document.getElementById("omnibox");
      if (wrap) bindSuggest(t, wrap, "omni");
      else bindSuggest(t, t, "omni");
    } else if (t.tagName === "INPUT" && t.closest && t.closest(".ntp-search")) {
      bindSuggest(t, t.closest(".ntp-search"), "ntp");
    }
  }, true);
  document.addEventListener("mousedown", function (ev) {
    if (!sg.box) return;
    if (ev.target === sg.input || (sg.box && sg.box.contains(ev.target))) return;
    closeSuggest();
  }, true);
  window.addEventListener("resize", placeSuggest);
  window.addEventListener("scroll", placeSuggest, true);
})();
