/* Round 11: Chrome feature core: helpers, tabs, reopen closed tab, zoom, print, full screen, source. */
(function () {
  "use strict";
  var R = window.__r11 = window.__r11 || {};
  if (R.core) return; R.core = 1;
  var doc = document;
  R.frameHooks = R.frameHooks || [];

  function q(s, r) { return (r || doc).querySelector(s); }
  function pane() { return q("#viewport .pane.active"); }
  function iframe() { var p = pane(); return p ? p.querySelector("iframe") : null; }
  function fdoc() { var f = iframe(); if (!f) return null; try { return f.contentDocument || null; } catch (e) { return null; } }

  try {
    if (!doc.getElementById("synd-r11css")) {
      var lk = doc.createElement("link"); lk.id = "synd-r11css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r11chrome.css";
      (doc.head || doc.documentElement).appendChild(lk);
    }
  } catch (e) {}

  function toast(msg) {
    var t = R.tEl;
    if (!t) { t = doc.createElement("div"); t.className = "r11-toast"; t.setAttribute("role", "status"); doc.body.appendChild(t); R.tEl = t; }
    t.textContent = String(msg); t.classList.add("on");
    clearTimeout(R.tT); R.tT = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }
  R.toast = toast;

  function go(url) {
    var b = q("#urlbar"); if (!b) return;
    b.value = url;
    b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }
  R.go = go;

  function brand(p, title) {
    var id = p.getAttribute("data-tab"); if (!id) return;
    var tab = doc.querySelector('#tabs .tab[data-id="' + id + '"]'); if (!tab) return;
    var tt = tab.querySelector(".title"); if (tt && tt.textContent !== title) tt.textContent = title;
    if (tab.getAttribute("title") !== title) tab.setAttribute("title", title);
    if (p.classList.contains("active") && doc.title !== title + " - Syndicate") doc.title = title + " - Syndicate";
  }
  R.brand = brand;

  function tabEls() { return [].slice.call(doc.querySelectorAll("#tabs .tab[data-id]")); }
  function stepTab(d) {
    var ts = tabEls(); if (!ts.length) return;
    var i = -1; for (var j = 0; j < ts.length; j++) if (ts[j].classList.contains("active")) i = j;
    if (i < 0) i = 0;
    ts[(i + d + ts.length) % ts.length].click();
  }
  function selectTab(n) { var ts = tabEls(); if (!ts.length) return; var i = n === 9 ? ts.length - 1 : Math.min(n - 1, ts.length - 1); if (i >= 0 && ts[i]) ts[i].click(); }
  R.stepTab = stepTab; R.selectTab = selectTab;

  function reopenClosed() {
    var a = []; try { a = JSON.parse(localStorage.getItem("syndicate.recentClosed") || "[]"); } catch (e) {}
    if (!Array.isArray(a)) a = [];
    var item = a.shift();
    while (item && !/^(https?:|syndicate:)/i.test(String(item.url || ""))) item = a.shift();
    if (!item) { toast("No recently closed tabs"); return; }
    try { localStorage.setItem("syndicate.recentClosed", JSON.stringify(a)); } catch (e) {}
    var nb = q("#newtab"); if (nb) nb.click();
    setTimeout(function () { go(item.url); }, 60);
    toast("Reopened: " + (item.title || item.url));
  }
  R.reopenClosed = reopenClosed;

  function zoom(delta) {
    var el = iframe() || (pane() && pane().querySelector(".page"));
    if (!el) return;
    var cur = parseFloat(el.style.zoom || "1"); if (!isFinite(cur) || cur <= 0) cur = 1;
    var next = delta === 0 ? 1 : Math.min(5, Math.max(0.25, Math.round((cur + delta) * 100) / 100));
    el.style.zoom = String(next);
    toast("Zoom " + Math.round(next * 100) + "%");
  }
  R.zoom = zoom;

  function printPage() {
    try { var f = iframe(); if (f && f.contentWindow) { f.contentWindow.focus(); f.contentWindow.print(); return; } } catch (e) {}
    try { window.print(); } catch (e) {}
  }
  function fullscreen() {
    try {
      if (doc.fullscreenElement) { doc.exitFullscreen(); toast("Exited full screen"); }
      else if (doc.documentElement.requestFullscreen) { doc.documentElement.requestFullscreen().catch(function () { toast("Full screen is not allowed here"); }); }
    } catch (e) { toast("Full screen is not allowed here"); }
  }
  function source() {
    var html = "", u = (q("#urlbar") || {}).value || "";
    try { var d = fdoc(); html = d && d.documentElement ? d.documentElement.outerHTML : (pane() ? pane().innerHTML : ""); } catch (e) { html = ""; }
    try { sessionStorage.setItem("syndicate.viewSource", JSON.stringify({ html: html, url: u })); } catch (e) {}
    go("syndicate://source");
  }
  R.source = source; R.printPage = printPage; R.fullscreen = fullscreen;
})();
