/* Round 11: Chrome keyboard shortcuts, frame key bindings and Chrome menu entries. */
(function () {
  "use strict";
  var R = window.__r11; if (!R || R.keys) return; R.keys = 1;
  var doc = document, frameHooks = R.frameHooks || [], bound = new WeakSet();

  function q(s, r) { return (r || doc).querySelector(s); }
  function onKey(ev) {
    var k = String(ev.key || "").toLowerCase(), m = ev.ctrlKey || ev.metaKey, sh = ev.shiftKey;
    if (!m && !/^F\d+$/.test(ev.key || "")) return;
    if (m && sh && k === "t") { ev.preventDefault(); ev.stopImmediatePropagation(); R.reopenClosed(); return; }
    if (m && sh && k === "n") { ev.preventDefault(); ev.stopImmediatePropagation(); R.toast("Private windows cannot open inside a web browser. Use a separate profile in Settings."); return; }
    if (m && k === "tab") { ev.preventDefault(); ev.stopImmediatePropagation(); R.stepTab(sh ? -1 : 1); return; }
    if (m && (k === "pageup" || k === "pagedown")) { ev.preventDefault(); ev.stopImmediatePropagation(); R.stepTab(k === "pageup" ? -1 : 1); return; }
    if (m && !sh && !ev.altKey && /^[1-9]$/.test(k)) { ev.preventDefault(); ev.stopImmediatePropagation(); R.selectTab(+k); return; }
    if (m && !sh && k === "j") { ev.preventDefault(); ev.stopImmediatePropagation(); R.go("syndicate://downloads"); return; }
    if (m && sh && (k === "delete" || k === "backspace")) { ev.preventDefault(); ev.stopImmediatePropagation(); if (R.openClear) R.openClear(); return; }
    if (m && !sh && k === "p") { ev.preventDefault(); ev.stopImmediatePropagation(); R.printPage(); return; }
    if (m && !sh && k === "u") { ev.preventDefault(); ev.stopImmediatePropagation(); R.source(); return; }
    if ((m && !sh && (k === "f" || k === "g")) || k === "f3") { ev.preventDefault(); ev.stopImmediatePropagation(); if (R.find) R.find.open(sh, k === "g" || k === "f3"); return; }
    if (ev.key === "F11") { ev.preventDefault(); ev.stopImmediatePropagation(); R.fullscreen(); return; }
    if (ev.key === "F12" || (m && sh && k === "i")) { ev.preventDefault(); ev.stopImmediatePropagation(); R.toast("Developer tools are not available in a web browser. Use Ctrl+U to view the page source."); return; }
    if (m && !ev.altKey && (k === "+" || k === "=" || ev.code === "NumpadAdd")) { ev.preventDefault(); ev.stopImmediatePropagation(); R.zoom(0.1); return; }
    if (m && !ev.altKey && (k === "-" || k === "_" || ev.code === "NumpadSubtract")) { ev.preventDefault(); ev.stopImmediatePropagation(); R.zoom(-0.1); return; }
    if (m && !ev.altKey && (k === "0" || ev.code === "Numpad0")) { ev.preventDefault(); ev.stopImmediatePropagation(); R.zoom(0); return; }
  }
  window.addEventListener("keydown", onKey, true);

  function bindDoc(d) {
    if (!d || bound.has(d)) return;
    bound.add(d);
    try { d.addEventListener("keydown", onKey, true); } catch (e) {}
    for (var i = 0; i < frameHooks.length; i++) { try { frameHooks[i](d); } catch (e) {} }
  }
  R.bindDoc = bindDoc;

  function mi(act, label, icon) {
    // data-m3 marks the row as a known menu item so the M3 menu builder keeps it.
    return '<button class="mi r11-mi" data-m3="r11-' + act + '" data-r11="' + act + '"><svg class="ic"><use href="#' + icon + '"/></svg>' + label + '</button>';
  }
  function ensureMenu() {
    var menu = q("#menu"); if (!menu || menu.querySelector(".r11-mi")) return;
    var set = menu.querySelector('[data-m3="settings"]');
    var sep = set && set.previousElementSibling && set.previousElementSibling.classList.contains("msep") ? set.previousElementSibling : null;
    var wrap = doc.createElement("div"); wrap.className = "r11-mis"; wrap.style.cssText = "display:contents";
    wrap.innerHTML = mi("downloads", "Downloads", "i-delete") + mi("find", "Find in page…", "i-search") + mi("clear", "Clear browsing data…", "i-info") + mi("print", "Print…", "i-apps") + mi("full", "Full screen", "i-cloud") + mi("source", "View page source", "i-ext");
    if (sep && sep.parentNode === menu) menu.insertBefore(wrap, sep); else menu.appendChild(wrap);
    wrap.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-r11]") : null; if (!b) return;
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      menu.hidden = true;
      var a = b.getAttribute("data-r11");
      if (a === "downloads") R.go("syndicate://downloads");
      else if (a === "find") { if (R.find) R.find.open(false, false); }
      else if (a === "clear") { if (R.openClear) R.openClear(); }
      else if (a === "print") R.printPage();
      else if (a === "full") R.fullscreen();
      else if (a === "source") R.source();
    }, true);
  }

  var bm = q("#btn-menu");
  if (bm && !bm.__r11m) { bm.__r11m = 1; bm.addEventListener("click", function () { setTimeout(ensureMenu, 30); setTimeout(ensureMenu, 260); }); }

  function scan() {
    bindDoc(doc);
    var fs = doc.querySelectorAll("#viewport iframe");
    for (var i = 0; i < fs.length; i++) { try { bindDoc(fs[i].contentDocument); } catch (e) {} }
    ensureMenu();
  }
  setInterval(scan, 450);
  scan();
})();
