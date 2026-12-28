/* ===== Round 5c: tab search button, recently-closed tracking, stable live refresh ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var DOWN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
  var KEY = "syndicate.recentClosed";
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function good(u) { return !!u && !/^syndicate:\/\//i.test(u); }
  function hist(title) {
    try { var h = read("syndicate.history", []); if (Array.isArray(h)) for (var i = 0; i < h.length; i++) if (h[i] && good(h[i].url) && h[i].title === title) return h[i].url; } catch (e) {}
    return "";
  }
  function snap() {
    var wins = read("syndicate.windows", []), used = {}, meta = window.__synTabMeta || {};
    return qa("#tabs .tab").map(function (t) {
      var ti = t.querySelector(".title, .tab-title");
      var title = ti ? ti.textContent.trim() : (t.title || "");
      var id = t.getAttribute("data-id"), m = meta[id], w = null;
      if (!m) for (var i = 0; i < wins.length; i++) if (!used[i] && wins[i] && wins[i].title === title) { w = wins[i]; used[i] = 1; break; }
      return { id: id, title: title, url: m ? (m.url || "") : (w ? (w.url || "") : "") };
    }).filter(function (x) { return x.title; });
  }
  var last = [];
  function track() {
    var now = snap(); if (!now.length) return;
    if (last.length) {
      last.forEach(function (o) {
        if (!o.id) return;
        if (now.some(function (n) { return n.id === o.id; })) return;
        var a = read(KEY, []); if (!Array.isArray(a)) a = [];
        a = a.filter(function (x) { return !(x.title === o.title && x.url === o.url); });
        a.unshift({ title: o.title, url: o.url, seen: Date.now() });
        write(KEY, a.slice(0, 5));
      });
    }
    now.forEach(function (n) {
      if (good(n.url)) return;
      for (var i = 0; i < last.length; i++) { var o = last[i]; if (((o.id && o.id === n.id) || (o.title && o.title === n.title)) && good(o.url)) { n.url = o.url; break; } }
      if (!good(n.url)) n.url = hist(n.title);
    });
    last = now;
  }
  function ensureBtn() {
    var strip = document.getElementById("tabstrip"), tabs = document.getElementById("tabs");
    if (!strip) return;
    var b = document.getElementById("tab-search-btn");
    if (!b) {
      b = document.createElement("button");
      b.id = "tab-search-btn"; b.type = "button"; b.title = "Search tabs"; b.setAttribute("aria-label", "Search tabs");
      b.innerHTML = DOWN;
      b.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (!window.__synTS) return;
        if (window.__synTS.isOpen()) window.__synTS.close(); else window.__synTS.open();
      });
    }
    // The app rewrites #tabs on every tab open, close and drag, so the button
    // must live in the static strip, just before the first tab. This keeps it
    // in place with no rebuild and no layout jump.
    if (b.parentNode !== strip || (tabs && tabs.parentNode === strip && b.nextSibling !== tabs)) {
      if (tabs && tabs.parentNode === strip) strip.insertBefore(b, tabs); else strip.insertBefore(b, strip.firstChild);
    }
  }
  var sig = "";
  function tick() {
    ensureBtn();
    try { track(); } catch (e) {}
    var old = q(".rtx-menu"); if (old) old.remove();
    var tabs = qa("#tabs .tab"), s = tabs.map(function (t) { return t.getAttribute("data-id") + (t.classList.contains("active") ? "*" : "") + ":" + ((t.querySelector(".title, .tab-title") || {}).textContent || ""); }).join("|") + "#" + qa("#tabs .tab .tclose").length + "#" + (function () { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } })();
    if (s !== sig) {
      sig = s;
      if (window.__synTS && window.__synTS.isOpen()) { try { window.__synTS.refresh(); } catch (e) {} }
    }
  }
  setInterval(function () { try { tick(); } catch (e) {} }, 160);
  setTimeout(tick, 350);
})();
