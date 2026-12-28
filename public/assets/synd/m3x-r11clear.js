/* Round 11: Clear browsing data dialog (Ctrl+Shift+Delete) and internal page text polish. */
(function () {
  "use strict";
  var R = window.__r11; if (!R || R.clear) return; R.clear = 1;
  var doc = document;
  R.openClear = function () {
    if (doc.getElementById("r11-clear")) return;
    var m = doc.createElement("div"); m.className = "r11-modal"; m.id = "r11-clear"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Clear browsing data");
    m.innerHTML = '<div class="r11-dlg"><h2>Clear browsing data</h2><p>Choose what to remove from this browser.</p><select id="r11-range" aria-label="Time range"><option value="0">All time</option><option value="1">Last hour</option><option value="1440">Last 24 hours</option><option value="10080">Last 7 days</option></select><label><input type="checkbox" checked data-c="history"> Browsing history</label><label><input type="checkbox" checked data-c="downloads"> Download history</label><label><input type="checkbox" checked data-c="cookies"> Cookies and site data</label><label><input type="checkbox" checked data-c="cache"> Cached images and files</label><div class="r11-dlg-act"><button type="button" class="r11-cancel">Cancel</button><button type="button" class="r11-ok">Clear data</button></div></div>';
    doc.body.appendChild(m);
    function key(ev) { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); close(); } }
    function close() { m.remove(); doc.removeEventListener("keydown", key, true); }
    doc.addEventListener("keydown", key, true);
    m.addEventListener("mousedown", function (ev) { if (ev.target === m) close(); });
    m.querySelector(".r11-cancel").addEventListener("click", close);
    m.querySelector(".r11-ok").addEventListener("click", function () {
      var mins = +m.querySelector("#r11-range").value, cut = mins ? Date.now() - mins * 60000 : 0, on = {};
      [].forEach.call(m.querySelectorAll("input[data-c]"), function (i) { on[i.getAttribute("data-c")] = i.checked; });
      if (on.history) {
        var cleared = false;
        if (!cut) { var cb = doc.querySelector("#viewport .pane.active .page [data-clear]"); if (cb) { try { cb.click(); cleared = true; } catch (e) {} } }
        if (!cleared) { try { if (cut) { var a = JSON.parse(localStorage.getItem("syndicate.history") || "[]"); localStorage.setItem("syndicate.history", JSON.stringify((Array.isArray(a) ? a : []).filter(function (x) { return (x.time || 0) < cut; }))); } else localStorage.removeItem("syndicate.history"); } catch (e) {} }
      }
      if (on.downloads) { var g = R.dlGet || function () { return []; }, s = R.dlSet || function () {}; s(cut ? g().filter(function (x) { return (x.time || 0) < cut; }) : []); }
      if (on.cache) { try { if (window.caches && caches.keys) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); }).catch(function () {}); } catch (e) {} }
      var reload = false;
      if (on.cookies) {
        reload = true;
        try { sessionStorage.clear(); } catch (e) {}
        try { if (indexedDB.databases) indexedDB.databases().then(function (list) { (list || []).forEach(function (db) { try { var rq = indexedDB.deleteDatabase(db.name); rq.onblocked = function () {}; } catch (e) {} }); }).catch(function () {}); } catch (e) {}
      }
      close();
      if (R.dlInvalidate) R.dlInvalidate();
      R.toast(reload ? "Browsing data cleared. Reload the page to sign out of sites." : "Browsing data cleared");
      var u = String((doc.getElementById("urlbar") || {}).value || "").replace(/\/+$/, "");
      if (u === "syndicate://history" && on.history && cut) R.toast("History cleared. Reopen History to refresh the list.");
    });
    setTimeout(function () { var ok = m.querySelector(".r11-ok"); if (ok) ok.focus(); }, 30);
  };

  function polish() {
    try {
      var p = doc.querySelector("#viewport .pane.active .page"); if (!p || p.querySelector("iframe")) return;
      var w = doc.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) {
        var v = n.nodeValue;
        if (v && v.indexOf("Scramjet") >= 0) n.nodeValue = v.replace(/Scramjet 2\.1/g, "Ramjet 2.0.67").replace(/Scramjet/g, "Ramjet");
      }
    } catch (e) {}
  }
  setInterval(polish, 800);
})();
