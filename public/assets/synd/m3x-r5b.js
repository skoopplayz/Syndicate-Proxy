(function () {
"use strict";
function q(s, r) { return (r || document).querySelector(s); }
function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
var IC = {
chev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>',
search: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>',
x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'
};
var CLOSED_KEY = "syndicate.recentClosed";
function read(key, d) { try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
function rel(t) {
var m = Math.max(0, Math.round((Date.now() - (t || Date.now())) / 60000));
if (m < 1) return "just now";
if (m < 60) return m + (m === 1 ? " min ago" : " mins ago");
var h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
var d = Math.round(h / 24); return d + (d === 1 ? " day ago" : " days ago");
}
function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return ""; } }
function favOf(u) {
if (!u) return "/assets/icons/icon-192.png";
if (/^syndicate:/i.test(u)) return "/assets/icons/icon-192.png";
var h = hostOf(u); return h ? "/api/favicon?u=" + encodeURIComponent(h) : "/assets/icons/icon-192.png";
}
function openTabs() {
var wins = read("syndicate.windows", []), meta = window.__synTabMeta || {}, used = {};
return qa("#tabs .tab").map(function (t) {
var ti = t.querySelector(".title, .tab-title"), title = ti ? ti.textContent.trim() : (t.title || ""), id = t.getAttribute("data-id"), m = meta[id], w = null;
if (!m) for (var i = 0; i < wins.length; i++) { if (!used[i] && wins[i] && wins[i].title === title) { w = wins[i]; used[i] = 1; break; } }
return { el: t, id: id, title: title, url: m ? (m.url || "") : (w ? (w.url || "") : ""), seen: Date.now(), active: t.classList.contains("active") };
}).filter(function (x) { return x.title; });
}
function histUrl(title, url) {
if (url && !/^syndicate:\/\//i.test(url)) return url;
try { var h = read("syndicate.history", []); if (!Array.isArray(h)) h = []; for (var i = 0; i < h.length; i++) { if (h[i] && h[i].url && !/^syndicate:\/\//i.test(h[i].url) && (!title || h[i].title === title)) return h[i].url; } } catch (e) {}
return url || "";
}
function closedList() { var a = read(CLOSED_KEY, []); if (!Array.isArray(a)) a = []; return a.map(function (x) { return { title: x.title, url: histUrl(x.title, x.url), seen: x.seen }; }); }
function pushClosed(item) {
var a = closedList().filter(function (x) { return !(x.title === item.title && x.url === item.url); });
a.unshift(item); write(CLOSED_KEY, a.slice(0, 5));
}
var lastOpen = [];
function trackClosed() {
var now = openTabs(); if (!now.length) return;
if (lastOpen.length) lastOpen.forEach(function (o) { if (o.id && !now.some(function (n) { return n.id === o.id; })) pushClosed({ title: o.title, url: o.url, seen: Date.now() }); });
lastOpen = now.map(function (o) { return { id: o.id, title: o.title, url: o.url }; });
}
function nav(u) {
if (!u) return;
var bar = document.getElementById("urlbar"); if (!bar) return;
bar.value = u; bar.dispatchEvent(new Event("input", { bubbles: true }));
bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
}
function rowHtml(r, key, recent) {
return '<div class="ts-row' + (r.active && !recent ? " on" : "") + '" data-k="' + key + '" role="option">' +
'<span class="ts-tile"><img class="ts-fav" alt="" src="' + favOf(r.url) + '"></span>' +
'<div class="ts-txt"><div class="ts-t">' + esc(r.title) + '</div><div class="ts-u">' + esc(r.url || "syndicate://newtab") + ' &bull; ' + rel(r.seen) + '</div></div>' +
'<button type="button" class="ts-x" data-x="1" title="' + (recent ? "Remove" : "Close tab") + '" aria-label="' + (recent ? "Remove" : "Close tab") + '">' + IC.x + '</button></div>';
}
var pop = null, rows = [], closed = [];
function closePop() { if (pop) { pop.remove(); pop = null; } }
function render(filter) {
if (!pop) return;
var f = (filter || "").trim().toLowerCase(), list = pop.querySelector(".ts-list"); if (!list) return;
var html = '<div class="ts-label">Open Tabs</div>', shown = 0;
rows.forEach(function (r, i) { if (f && (r.title + " " + r.url).toLowerCase().indexOf(f) < 0) return; html += rowHtml(r, "o" + i, false); shown++; });
if (!shown && !closed.length) html += '<div class="ts-empty">No tabs found</div>';
if (closed.length) {
var ch = "";
closed.forEach(function (r, i) { if (f && (r.title + " " + r.url).toLowerCase().indexOf(f) < 0) return; ch += rowHtml(r, "c" + i, true); });
if (ch) html += '<div class="ts-label ts-recent-h">Recently Closed<button type="button" class="ts-chev" aria-label="Toggle recently closed">' + IC.chev + '</button></div><div class="ts-recent">' + ch + '</div>';
}
list.innerHTML = html;
}
function refreshRows(keepFilter) {
if (!pop) return;
rows = openTabs(); closed = closedList();
var inp = pop.querySelector("input");
render(keepFilter && inp ? inp.value : "");
}
function openPop() {
closePop();
var old = q(".rtx-menu"); if (old) old.remove();
rows = openTabs(); closed = closedList();
if (!rows.length && !closed.length) return;
pop = document.createElement("div"); pop.id = "tab-search"; pop.className = "ts-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Search Tabs");
pop.innerHTML = '<div class="ts-input">' + IC.search + '<input placeholder="Search Tabs" aria-label="Search Tabs" autocomplete="off" spellcheck="false"><span class="ts-kbd">Ctrl+Shift+A</span></div><div class="ts-divider"></div><div class="ts-list"></div>';
document.body.appendChild(pop);
var tb = document.getElementById("tabs"), top = tb ? Math.round(tb.getBoundingClientRect().bottom) : 40;
pop.style.top = (top + 4) + "px";
var inp = pop.querySelector("input");
inp.addEventListener("input", function () { render(inp.value); });
pop.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
pop.addEventListener("click", function (ev) {
var t = ev.target; if (!t || !t.closest) return;
var chev = t.closest(".ts-chev");
if (chev) { var h = pop.querySelector(".ts-recent-h"), body = pop.querySelector(".ts-recent"); if (h) h.classList.toggle("closed"); if (body) body.classList.toggle("closed"); return; }
var row = t.closest(".ts-row"); if (!row) return;
var key = row.getAttribute("data-k") || "", idx = Number(key.slice(1)), data = key.charAt(0) === "c" ? closed[idx] : rows[idx];
if (!data) return;
if (t.closest(".ts-x")) {
if (key.charAt(0) === "c") {
var a = closedList().filter(function (x) { return !(x.title === data.title && x.url === data.url); });
write(CLOSED_KEY, a); refreshRows(true);
} else {
var cb = data.el.querySelector(".tclose, [data-close]"); if (cb) cb.click();
setTimeout(function () { refreshRows(true); }, 60);
setTimeout(function () { refreshRows(true); }, 180);
}
return;
}
if (key.charAt(0) === "c") { var u = histUrl(data.title, data.url); closePop(); if (u) nav(u); }
else { var el = data.el; closePop(); if (el) el.click(); }
});
render("");
setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
}
window.__synTS = {
open: function () { openPop(); },
close: function () { closePop(); },
isOpen: function () { return !!pop; },
refresh: function () { refreshRows(true); }
};
setInterval(function () { try { trackClosed(); } catch (e) {} }, 300);
})();
