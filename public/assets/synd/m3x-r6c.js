/* ===== Round 6c: Syndicate Web Store — extension detail page and install flow ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var W = window.__r6ws = { pending: null, prog: 0, esc: esc };
  W.BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/></svg>';
  W.installed = function (ext, cb) {
    function done(list) {
      var ok = false;
      for (var i = 0; i < list.length; i++) {
        var e = list[i] || {}, man = e.manifest || e;
        var nm = String(man.name || e.name || "").toLowerCase();
        if ((ext.id && (e.id === ext.id || man.id === ext.id)) || (ext.name && nm === String(ext.name).toLowerCase())) { ok = true; break; }
      }
      cb(ok);
    }
    try {
      var req = indexedDB.open("sapphire_extensions");
      req.onerror = function () { cb(false); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains("extensions")) { cb(false); return; }
        try {
          var g = db.transaction("extensions", "readonly").objectStore("extensions").getAll();
          g.onsuccess = function () { done(g.result || []); };
          g.onerror = function () { cb(false); };
        } catch (e) { cb(false); }
      };
    } catch (e) { cb(false); }
  };
  W.showDetail = function (cp, ext) {
    W.removeDetail(cp);
    var det = document.createElement("div"); det.className = "r6-det";
    var cat = ext.meta && ext.meta !== "Chrome Web Store" ? ext.meta : "Extensions";
    var author = ext.author && ext.author !== "Chrome Web Store" ? ext.author : "Chrome Web Store publisher";
    var busy = !!ext.__busy;
    det.innerHTML =
      '<div class="r6-det-top"><button type="button" class="r6-back" aria-label="Back to Web Store">' + W.BACK + '</button><span>Web Store</span><i>/</i><b>' + esc(ext.name) + '</b></div>' +
      '<div class="r6-det-hero"><div class="r6-det-ico"><img alt="" src="/api/store/icon/' + encodeURIComponent(ext.id) + '" onerror="this.style.visibility=\'hidden\'"></div>' +
      '<div class="r6-det-meta"><h1>' + esc(ext.name) + '</h1><p>' + esc(author) + '</p><div class="r6-badges"><span>Extension</span><span>' + esc(cat) + '</span><span>Chrome Web Store</span></div></div></div>' +
      '<div class="r6-det-cta"><button type="button" class="r6-inst" data-mode="install"' + (busy ? " disabled" : "") + '>' + (busy ? "Adding\u2026" : "Install to Syndicate") + '</button><span class="r6-state"></span></div>' +
      '<section class="r6-dcard"><h2>Overview</h2><p>' + esc(ext.desc || "No description is available for this extension.") + '</p></section>' +
      '<section class="r6-dcard"><h2>Details</h2><dl><dt>Author</dt><dd>' + esc(author) + '</dd><dt>Category</dt><dd>' + esc(cat) + '</dd><dt>Extension ID</dt><dd class="r6-mono">' + esc(ext.id || "\u2014") + '</dd><dt>Source</dt><dd>Chrome Web Store catalog</dd><dt>Runs in</dt><dd>Syndicate (Scramjet 2.1 \u00b7 Sapphire)</dd></dl></section>';
    if (!ext.desc) {
      fetch("/api/store/search?q=" + encodeURIComponent(ext.name)).then(function (r) { return r.json(); }).then(function (j) {
        var list = (j && j.results) || [], hit = null;
        for (var i = 0; i < list.length; i++) if (list[i].id === ext.id) { hit = list[i]; break; }
        if (!hit || !hit.desc) return;
        ext.desc = hit.desc;
        var p = det.querySelector(".r6-dcard p");
        if (p && cp.querySelector(".r6-det") === det) p.textContent = hit.desc;
      }).catch(function () {});
    }
    det.addEventListener("click", function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      ev.stopPropagation();
      if (t.closest(".r6-back")) { W.pending = null; det.remove(); return; }
      var inst = t.closest(".r6-inst"); if (!inst || inst.disabled) return;
      if (inst.getAttribute("data-mode") === "remove") W.uninstall(cp, ext, inst); else W.install(cp, ext, inst);
    });
    cp.appendChild(det);
    W.placeDet(cp);
    W.installed(ext, function (ok) {
      if (cp.querySelector(".r6-det") !== det) return;
      var b = det.querySelector(".r6-inst"), s = det.querySelector(".r6-state");
      if (!b) return;
      if (ext.__busy) { b.disabled = true; b.textContent = "Adding\u2026"; return; }
      s.textContent = ok ? "Added to Syndicate" : "";
      b.disabled = false;
      b.textContent = ok ? "Remove from Syndicate" : "Install to Syndicate";
      b.setAttribute("data-mode", ok ? "remove" : "install");
      b.classList.toggle("rm", ok);
    });
  };
  function runNative(cp, ext, attr, cb) {
    var inp = cp.querySelector(".ws-search input");
    if (inp) { W.prog++; inp.value = ext.name; inp.dispatchEvent(new Event("input", { bubbles: true })); W.prog--; }
    var n = 0;
    var iv = setInterval(function () {
      var c2 = q(".zcp.z-ws"); if (!c2) return;
      var b = c2.querySelector("[" + attr + '="' + ext.id + '"]');
      if (b) { clearInterval(iv); if (!b.disabled) b.click(); if (cb) cb(); }
      else if (++n > 30) { clearInterval(iv); if (cb) cb(); }
    }, 200);
  }
  W.install = function (cp, ext, btn) {
    W.pending = ext; ext.__busy = 1;
    btn.disabled = true; btn.textContent = "Adding\u2026";
    runNative(cp, ext, "data-add", function () {
      var n = 0;
      var iv = setInterval(function () {
        W.installed(ext, function (ok) {
          if (ok) {
            clearInterval(iv); ext.__busy = 0;
            var d = q(".zcp.z-ws .r6-det"); if (!d) return;
            var b = d.querySelector(".r6-inst"), s = d.querySelector(".r6-state");
            if (s) s.textContent = "Added to Syndicate";
            if (b) { b.disabled = false; b.textContent = "Remove from Syndicate"; b.setAttribute("data-mode", "remove"); b.classList.add("rm"); }
          }
        });
        if (++n > 22) {
          clearInterval(iv); ext.__busy = 0;
          var d2 = q(".zcp.z-ws .r6-det"); if (!d2) return;
          var b2 = d2.querySelector(".r6-inst");
          if (b2 && b2.getAttribute("data-mode") === "install") { b2.disabled = false; b2.textContent = "Install to Syndicate"; }
        }
      }, 700);
    });
  };
  W.uninstall = function (cp, ext, btn) {
    W.pending = ext; ext.__busy = 1;
    btn.disabled = true; btn.textContent = "Removing\u2026";
    runNative(cp, ext, "data-rm", function () {
      var n = 0;
      var iv = setInterval(function () {
        W.installed(ext, function (ok) {
          if (!ok) {
            clearInterval(iv); ext.__busy = 0;
            var d = q(".zcp.z-ws .r6-det"); if (!d) return;
            var b = d.querySelector(".r6-inst"), s = d.querySelector(".r6-state");
            if (s) s.textContent = "";
            if (b) { b.disabled = false; b.textContent = "Install to Syndicate"; b.setAttribute("data-mode", "install"); b.classList.remove("rm"); }
          }
        });
        if (++n > 22) {
          clearInterval(iv); ext.__busy = 0;
          var d2 = q(".zcp.z-ws .r6-det"); var b2 = d2 && d2.querySelector(".r6-inst");
          if (b2) b2.disabled = false;
        }
      }, 700);
    });
  };
})();
