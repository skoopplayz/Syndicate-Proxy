// Syndicate search suggestions: DuckDuckGo autocomplete fetched via /api/suggest.
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // ---- search suggestions (DuckDuckGo via /api/suggest) ---------------------
  var sg = { box: null, input: null, anchor: null, items: [], sel: -1, typed: "", reqId: 0, timer: 0, mode: "omni", bound: [] };
  function closeSuggest() {
    if (sg.box) { sg.box.remove(); sg.box = null; }
    sg.items = []; sg.sel = -1;
  }
  function placeSuggest() {
    if (!sg.box || !sg.anchor) return;
    var r = sg.anchor.getBoundingClientRect();
    sg.box.style.left = r.left + "px";
    sg.box.style.top = (r.bottom + 2) + "px";
    sg.box.style.width = r.width + "px";
  }
  function drawSuggest() {
    if (!sg.box) return;
    if (!sg.items.length) { closeSuggest(); return; }
    var t = (sg.typed || "").trim();
    sg.box.innerHTML = sg.items.map(function (q, i) {
      var html;
      if (t && q.toLowerCase().indexOf(t.toLowerCase()) === 0) html = esc(q.slice(0, t.length)) + "<b>" + esc(q.slice(t.length)) + "</b>";
      else html = "<b>" + esc(q) + "</b>";
      return '<div class="sg-row' + (i === sg.sel ? " on" : "") + '" data-sg="' + i + '">' + '<svg class="ic"><use href="#i-search"/></svg><span class="sg-t">' + html + '</span><span class="sg-hint">\u2014 DuckDuckGo search</span></div>';
    }).join("");
    placeSuggest();
  }
  function looksLikeUrl(v) {
    return /^[a-z][a-z0-9+.-]*:\/\//i.test(v) || /^(about|data|javascript|mailto|file):/i.test(v) || /^localhost(:\d+)?([\/?#]|$)/i.test(v) || /^[^\s]+\.[a-z]{2,}([\/?#:]\S*)?$/i.test(v);
  }
  function requestSuggest(v) {
    var id = ++sg.reqId;
    var q = v.trim();
    if (!q || looksLikeUrl(q)) { closeSuggest(); return; }
    fetch("/api/suggest?q=" + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
      if (id !== sg.reqId) return;
      if (!sg.input || (sg.input.value || "").trim() !== q) return;
      var list = (j && j.suggestions) || [];
      if (!Array.isArray(list)) list = [];
      var out = [q];
      for (var i = 0; i < list.length && out.length < 7; i++) if (list[i] && out.indexOf(list[i]) < 0) out.push(list[i]);
      sg.items = out;
      sg.sel = -1;
      if (!sg.box) {
        sg.box = document.createElement("div");
        sg.box.id = "cr-suggest";
        sg.box.className = "sg-box";
        sg.box.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
        sg.box.addEventListener("click", function (ev) {
          var row = ev.target.closest ? ev.target.closest("[data-sg]") : null;
          if (!row) return;
          pickSuggest(Number(row.getAttribute("data-sg")));
        });
        document.body.appendChild(sg.box);
      }
      drawSuggest();
    }).catch(function () {});
  }
  function pickSuggest(i) {
    if (i < 0 || i >= sg.items.length) return;
    var input = sg.input;
    if (!input) return;
    input.value = sg.items[i];
    closeSuggest();
    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  }
  function onInput() {
    var v = sg.input ? sg.input.value : "";
    sg.typed = v;
    sg.sel = -1;
    clearTimeout(sg.timer);
    sg.timer = setTimeout(function () { requestSuggest(v); }, 130);
  }
  function onKey(ev) {
    if (!sg.box) return;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      if (sg.sel < sg.items.length - 1) sg.sel += 1;
      sg.input.value = sg.items[sg.sel] || sg.typed;
      drawSuggest();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      sg.sel -= 1;
      if (sg.sel < 0) { sg.sel = -1; sg.input.value = sg.typed; } else sg.input.value = sg.items[sg.sel];
      drawSuggest();
    } else if (ev.key === "Enter") {
      if (sg.sel >= 0 && sg.items[sg.sel]) sg.input.value = sg.items[sg.sel];
      closeSuggest();
    } else if (ev.key === "Escape") {
      closeSuggest();
    } else if (ev.key === "Tab" && sg.sel >= 0) {
      ev.preventDefault();
      ev.stopPropagation();
      sg.input.value = sg.items[sg.sel];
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

  window.addEventListener("resize", placeSuggest);
  window.addEventListener("scroll", placeSuggest, true);
})();
