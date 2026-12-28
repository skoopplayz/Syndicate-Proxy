/* ===== Round 7d2: Keyboard shortcuts tab inside the Extensions page ===== */
(function () {
  "use strict";
  var X = window.__r7ext;
  if (!X) return;
  var q = X.q, esc = X.esc, get = X.get, set = X.set, toast = X.toast, SH = X.SH;
  var rec = null;
  var TEMPLATE = '<div class="r7-pane-h"><h2>Keyboard shortcuts</h2><p>Click a shortcut, then press the new keys. Changes are saved on this browser and work everywhere in Syndicate.</p></div>' +
    '<div class="r7-card r7-list" id="r7-sk-list"></div>' +
    '<div style="margin-top:14px"><button type="button" class="r7-btn" data-r7sk-reset>Restore defaults</button></div>';
  function panelNow() { return q(".cp.z-ext .r7-xpanel[data-r7tab='keys']"); }
  function draw(panel) {
    if (!panel) return;
    var host = q("#r7-sk-list", panel); if (!host) return;
    var map = X.shortMap();
    host.innerHTML = SH.map(function (s) {
      var on = rec && rec.act === s[0];
      return '<div class="r7-li"><div class="r7-li-t"><b>' + esc(s[1]) + '</b></div><button type="button" class="r7-key' + (on ? " rec" : "") + '" data-r7sk="' + s[0] + '">' + (on ? "Press keys..." : esc(map[s[0]])) + '</button></div>';
    }).join("");
  }
  function mount(panel) {
    if (!panel) return;
    var host = q("#r7-sk-mount", panel);
    if (!host) return;
    if (!q("#r7-sk-list", panel)) host.innerHTML = TEMPLATE;
    draw(panel);
  }
  window.__r7keys = { mount: mount, draw: draw };
  document.addEventListener("click", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var panel = t.closest(".cp.z-ext .r7-xpanel[data-r7tab='keys']"); if (!panel) return;
    var sk = t.closest("[data-r7sk]");
    if (sk) { ev.preventDefault(); rec = { act: sk.getAttribute("data-r7sk") }; draw(panel); return; }
    if (t.closest("[data-r7sk-reset]")) { rec = null; set("shortcuts", {}); toast("Shortcuts restored"); draw(panel); }
  }, true);
  window.addEventListener("keydown", function (e) {
    if (!rec) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === "Escape") { rec = null; draw(panelNow()); return; }
    var c = X.combo(e); if (!c) return;
    var o = get("shortcuts", {}) || {}; o[rec.act] = c; set("shortcuts", o); rec = null;
    draw(panelNow()); toast("Shortcut saved: " + c);
  }, true);
  setInterval(function () {
    try {
      var ps = [].slice.call(document.querySelectorAll(".cp.z-ext .r7-xpanel[data-r7tab='keys']"));
      for (var i = 0; i < ps.length; i++) { var host = q("#r7-sk-mount", ps[i]); if (host && !q("#r7-sk-list", ps[i])) mount(ps[i]); }
    } catch (e) {}
  }, 300);
})();
