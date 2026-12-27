/* ===== Round 5c: tab search button, recently-closed tracking, old menu replace ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var DOWN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
  var KEY = "syndicate.recentClosed";
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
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
    last = now;
  }
  function ensureBtn() {
    var tb = document.getElementById("tabs"); if (!tb) return;
    if (q("#tab-search-btn", tb)) return;
    var b = document.createElement("button");
    b.id = "tab-search-btn"; b.type = "button"; b.title = "Search tabs"; b.setAttribute("aria-label", "Search tabs");
    b.innerHTML = DOWN;
    b.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (window.__synTS.isOpen()) window.__synTS.close(); else window.__synTS.open();
    });
    tb.insertBefore(b, tb.firstChild);
  }
  function tick() {
    ensureBtn();
    try { track(); } catch (e) {}
    var old = q(".rtx-menu");
    if (old) { old.remove(); if (window.__synTS && !window.__synTS.isOpen()) window.__synTS.open(); }
  }
  setInterval(function () { try { tick(); } catch (e) {} }, 300);
  setTimeout(tick, 350);
})();
