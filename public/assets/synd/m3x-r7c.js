/* ===== Round 7c: tune icon, popups outside-close, game auto-launch, incognito icon ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  var TUNE = '<svg class="ic r6-tune" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="8" r="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M11.5 8H20M4 16h8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="17" cy="16" r="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  var INCOG = '<path d="M12 3c-1.9 0-3.5 1.3-3.9 3L6.5 9.5H3c-.6 0-1 .4-1 1l.5 5.5c.1 1.7 1.5 3 3.2 3 .9 0 1.7-.4 2.3-1l1-1h8l1 1c.6.6 1.4 1 2.3 1 1.7 0 3.1-1.3 3.2-3l.5-5.5c0-.6-.4-1-1-1h-3.5l-1.6-3.5C15.5 4.3 13.9 3 12 3Zm0 2c.9 0 1.7.6 1.9 1.5l.9 2.5H9.2l.9-2.5C10.3 5.6 11.1 5 12 5ZM8 12.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm8 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"/>';

  // 1. Tune / site controls icon: two rows, circle-left + line-right, then line-left + circle-right.
  function tune() {
    var b = document.getElementById("site-ctl");
    if (b) {
      var s = b.querySelector("svg");
      if (!s || !s.classList.contains("r7-tune")) {
        b.innerHTML = TUNE; b.title = "Site controls"; b.classList.remove("lock-ok", "lock-bad");
        s = b.querySelector("svg"); if (s) s.classList.add("r7-tune");
      } else if (!s.getAttribute("viewBox")) s.setAttribute("viewBox", "0 0 24 24");
    }
  }

  // 2. Official incognito icon (new Chrome hat + glasses glyph).
  function incog() {
    var sym = document.getElementById("i-incog");
    if (sym && !sym.__r7) { sym.innerHTML = INCOG; sym.__r7 = 1; }
    var rows = document.querySelectorAll("#menu .mi, #menu button, .popup .mi");
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.__r7i || !/incognito/i.test(r.textContent || "")) continue;
      var svg = r.querySelector("svg");
      if (!svg) continue;
      r.__r7i = 1;
      if (!svg.getAttribute("viewBox")) svg.setAttribute("viewBox", "0 0 24 24");
      svg.innerHTML = INCOG;
    }
    var pill = document.querySelector(".incog-pill svg");
    if (pill && !pill.__r7i) { pill.__r7i = 1; if (!pill.getAttribute("viewBox")) pill.setAttribute("viewBox", "0 0 24 24"); pill.innerHTML = INCOG; }
  }

  // 3. Games: skip the Cancel / Play dialog and launch immediately.
  function launchGame(d) {
    if (!d || d.__r7go) return;
    var play = d.querySelector("[data-m3g-play]");
    if (!play) return;
    d.__r7go = 1; d.classList.add("r7-autolaunch");
    try { play.click(); } catch (e) {}
    try { d.remove(); } catch (e) {}
  }
  var mo = new MutationObserver(function () {
    var ds = document.querySelectorAll("#m3-game-dialog");
    for (var i = 0; i < ds.length; i++) launchGame(ds[i]);
    try { incog(); } catch (e) {}
  });
  try { mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}

  // 4. Popups close when you click / tap anywhere else.
  document.addEventListener("pointerdown", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    try {
      var em = q(".eng-menu");
      if (em && !t.closest(".eng-menu, .om-eng, .ntp-eng, #om-engine")) em.remove();
      var m = document.getElementById("menu");
      if (m && !m.hidden && !t.closest("#menu") && !t.closest("#btn-menu")) m.hidden = true;
      var xm = document.getElementById("ext-menu");
      if (xm && !t.closest("#ext-menu") && !t.closest("#btn-ext") && !t.closest("#pinned-exts")) {
        var xc = xm.querySelector(".ep-close");
        if (xc) { xc.click(); } else if (!xm.hidden && xm.style.display !== "none") { xm.style.display = "none"; }
      }
      var si = document.getElementById("syn-siteinfo");
      if (si && !t.closest("#syn-siteinfo") && !t.closest("#site-ctl")) si.remove();
      var xp = document.getElementById("ext-popup");
      if (xp && !t.closest("#ext-popup") && !t.closest("#pinned-exts") && !t.closest("#btn-ext") && !t.closest("#ext-menu")) {
        var xpc = xp.querySelector(".ep-close, .ext-popup-close, [data-close]");
        if (xpc) xpc.click(); else xp.remove();
      }
      var bm = q("#syn-back-menu");
      if (bm && !t.closest("#syn-back-menu") && !t.closest("#btn-back")) bm.remove();
    } catch (e) {}
  }, true);

  // 5. Clicking a tab in #menu closes the menu; keep existing handlers, just close after.
  document.addEventListener("click", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var m = document.getElementById("menu");
    if (m && !m.hidden && t.closest("#menu .mi")) setTimeout(function () { if (!t.closest("#menu [data-m3='incognito']")) m.hidden = true; }, 0);
  });

  setInterval(function () {
    try { tune(); incog(); } catch (e) {}
    var ds = document.querySelectorAll("#m3-game-dialog"); for (var i = 0; i < ds.length; i++) launchGame(ds[i]);
  }, 180);
  setTimeout(function () { try { tune(); incog(); } catch (e) {} }, 300);
})();
