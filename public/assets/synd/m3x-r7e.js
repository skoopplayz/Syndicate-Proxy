/* Round 7e: Extension search suggestions (installed + Chrome Web Store) */
(function () {
"use strict";
function q(s, r) { return (r || document).querySelector(s); }
function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function go(u) { var b = q("#urlbar"); if (!b) return; b.focus(); b.value = u; b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); }
var cache = {}, timer = 0, lastQ = null, ac = null;
function extCp() { var cps = qa("#viewport .pane.active .cp.z-ext"); return cps.length ? cps[cps.length - 1] : null; }
function installed(cp) {
  return qa(".ex-card", cp).map(function (c) {
    var nm = c.querySelector(".rname"), idEl = c.querySelector("[data-remove]"), img = c.querySelector("img");
    var name = nm ? nm.textContent.trim() : "";
    if (!name) { var b = c.querySelector("b"); name = b ? b.textContent.trim() : ""; }
    return { name: name, id: idEl ? idEl.getAttribute("data-remove") : "", icon: img ? img.src : "", card: c };
  }).filter(function (x) { return x.name; });
}
function close() { if (ac) { ac.remove(); ac = null; } var inp = q(".cp.z-ext .cp-search input"); if (inp) inp.setAttribute("aria-expanded", "false"); }
function paint(cp, list, qtext, web) {
  var inp = q(".cp-search input", cp); if (!inp) return;
  close();
  ac = document.createElement("div"); ac.className = "r7-sg"; ac.setAttribute("role", "listbox");
  var html = "";
  if (list.length) {
    html += '<div class="r7-sg-h">' + (web ? "Chrome Web Store" : "Installed extensions") + '</div>';
    html += list.map(function (x, i) {
      var sub = web ? ((x.author && x.author !== "Chrome Web Store" ? x.author : "Chrome Web Store") + (x.category ? " \u00b7 " + x.category : "")) : ("Installed \u00b7 " + (x.id || "Syndicate"));
      return '<button type="button" class="r7-sg-i" role="option" data-r7sgi="' + i + '"><span class="r7-sg-ic">' + (x.icon ? '<img alt="" src="' + esc(x.icon) + '" onerror="this.style.visibility=\'hidden\'">' : "") + '</span><span class="r7-sg-t"><b>' + esc(x.name) + '</b><small>' + esc(sub) + '</small></span><span class="r7-sg-badge' + (web ? "" : " inst") + '">' + (web ? "Web Store" : "Installed") + '</span></button>';
    }).join("");
  } else if (qtext) {
    html += '<div class="r7-sg-empty">' + (web === "loading" ? "Searching the Chrome Web Store\u2026" : "No extensions found for \u201c" + esc(qtext) + "\u201d") + '</div>';
  }
  if (!html) { close(); return; }
  ac.innerHTML = html; ac.__items = list; ac.__web = !!web;
  var host = q(".cp-search", cp) || inp.parentNode;
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  host.appendChild(ac); inp.setAttribute("aria-expanded", "true");
}
function update(cp) {
  var inp = q(".cp-search input", cp); if (!inp) return;
  var query = (inp.value || "").trim();
  if (!query) { paint(cp, installed(cp).slice(0, 8), "", false); return; }
  var ql = query.toLowerCase(), ins = installed(cp).filter(function (x) { return x.name.toLowerCase().indexOf(ql) >= 0; });
  if (lastQ === query && cache[query]) { paint(cp, cache[query].slice(0, 8), query, true); return; }
  paint(cp, ins, query, "loading");
  clearTimeout(timer);
  timer = setTimeout(function () {
    if (!/^[a-z0-9 ._+-]{1,40}$/i.test(query)) { paint(cp, ins, query, true); return; }
    fetch("/api/store/search?q=" + encodeURIComponent(query)).then(function (r) { return r.json(); }).then(function (j) {
      var rs = (j && (j.results || j.extensions || j.items)) || (Array.isArray(j) ? j : []); if (!Array.isArray(rs)) rs = [];
      var cur = extCp(), ci = cur ? q(".cp-search input", cur) : null;
      cache[query] = rs; lastQ = query;
      if (cur && ci && (ci.value || "").trim() === query) paint(cur, rs.slice(0, 8), query, true);
    }).catch(function () {
      var cur = extCp(), ci = cur ? q(".cp-search input", cur) : null;
      if (cur && ci && (ci.value || "").trim() === query) paint(cur, ins, query, true);
    });
  }, 200);
}
function pick(cp, item, isWeb) {
  var inp = q(".cp-search input", cp); if (!inp) return;
  if (isWeb) {
    var ext = { id: item.id || "", name: item.name || "Extension", icon: item.icon || "", author: item.author || "", desc: item.desc || item.description || "", meta: item.category || item.meta || "", category: item.category || "", mv: item.mv || 3 };
    if (window.__r6ws) window.__r6ws.pending = ext;
    close(); inp.value = ""; try { inp.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
    go("syndicate://webstore"); return;
  }
  inp.value = item.name || ""; try { inp.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {}
  var myTab = q(".r7-xtab[data-r7tab='my']", cp); if (myTab) myTab.click();
  if (item.card) { item.card.scrollIntoView({ block: "nearest", behavior: "smooth" }); item.card.classList.add("r7-hit"); setTimeout(function () { item.card.classList.remove("r7-hit"); }, 1200); }
  close(); inp.focus();
}
function activeItem() { var items = ac ? qa(".r7-sg-i", ac) : []; for (var i = 0; i < items.length; i++) if (items[i].classList.contains("on")) return i; return -1; }
document.addEventListener("focusin", function (ev) {
  var t = ev.target; if (!t || !t.closest) return;
  var inp = t.closest(".cp-search input"); if (!inp) return;
  var cp = t.closest(".cp.z-ext"); if (cp) update(cp);
}, true);
document.addEventListener("input", function (ev) {
  var t = ev.target; if (!t || !t.closest) return;
  var inp = t.closest(".cp-search input"); if (!inp) return;
  var cp = t.closest(".cp.z-ext"); if (!cp) return;
  if (cp.__r7tab && cp.__r7tab !== "my") { var myTab = q(".r7-xtab[data-r7tab='my']", cp); if (myTab) myTab.click(); }
  update(cp);
}, true);
document.addEventListener("mousedown", function (ev) { var t = ev.target; if (t && t.closest && (t.closest(".r7-sg") || t.closest(".cp-search"))) ev.preventDefault(); }, true);
document.addEventListener("click", function (ev) {
  var t = ev.target; if (!t || !t.closest) return;
  var it = t.closest(".r7-sg-i");
  if (it && ac) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    var cp = extCp(); if (!cp) return;
    var item = (ac.__items || [])[Number(it.getAttribute("data-r7sgi"))]; if (item) pick(cp, item, ac.__web);
    return;
  }
  if (!t.closest(".cp-search") && !t.closest(".r7-sg")) close();
}, true);
document.addEventListener("pointerdown", function (ev) { var t = ev.target; if (t && t.closest && !t.closest(".cp-search") && !t.closest(".r7-sg")) close(); }, true);
window.addEventListener("keydown", function (e) {
  if (!ac) return;
  var t = e.target; if (!t || !t.closest || !t.closest(".cp-search input")) return;
  var cp = extCp(); if (!cp) return;
  var items = qa(".r7-sg-i", ac);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!items.length) return;
    var cur = activeItem(), nx = e.key === "ArrowDown" ? (cur + 1) % items.length : (cur <= 0 ? items.length - 1 : cur - 1);
    items.forEach(function (x, i) { x.classList.toggle("on", i === nx); }); items[nx].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter") {
    var cur2 = activeItem();
    if (cur2 >= 0 && ac.__items && ac.__items[cur2]) { e.preventDefault(); e.stopImmediatePropagation(); pick(cp, ac.__items[cur2], ac.__web); }
  } else if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
}, true);
setInterval(function () { if (ac) { var cp = extCp(); if (!cp || !document.body.contains(ac)) close(); } }, 500);
})();
