/* Round 7d: Extensions page tabs: My extensions / Userscripts / Keyboard shortcuts */
(function () {
"use strict";
function q(s, r) { return (r || document).querySelector(s); }
function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function get(k, d) { try { var v = localStorage.getItem("syndicate." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function set(k, v) { try { localStorage.setItem("syndicate." + k, JSON.stringify(v)); } catch (e) {} }
function toast(m) {
  try { if (typeof window.__syndToast === "function") { window.__syndToast(String(m)); return; } } catch (e) {}
  try { var o = q(".r7-toast"); if (o) o.remove(); var t = document.createElement("div"); t.className = "r7-toast"; t.textContent = String(m); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1900); } catch (e) {}
}
var SH = [["newtab", "New tab", "Ctrl+T"], ["newincognito", "New Incognito window", "Ctrl+Shift+N"], ["closetab", "Close tab", "Ctrl+W"], ["addressbar", "Focus the address bar", "Ctrl+L"], ["reload", "Reload page", "Ctrl+R"], ["ai", "Open Syndicate AI", "Ctrl+Shift+A"], ["history", "Open History", "Ctrl+H"], ["bookmarks", "Open Bookmarks", "Ctrl+Shift+B"], ["extensions", "Open Extensions", "Alt+Shift+E"], ["settings", "Open Settings", "Ctrl+Shift+S"], ["cloud", "Open Syndicate Cloud", "Ctrl+Shift+C"]];
function combo(e) {
  var p = []; if (e.ctrlKey || e.metaKey) p.push("Ctrl"); if (e.altKey) p.push("Alt"); if (e.shiftKey) p.push("Shift");
  var k = e.key; if (k === " ") k = "Space"; if (k && k.length === 1) k = k.toUpperCase();
  if (!k || ["Control", "Shift", "Alt", "Meta"].indexOf(k) >= 0) return "";
  p.push(k); return p.join("+");
}
function shortMap() { var o = get("shortcuts", {}) || {}, out = {}; SH.forEach(function (s) { out[s[0]] = o[s[0]] || s[2]; }); return out; }
window.__r7ext = { q: q, qa: qa, esc: esc, get: get, set: set, toast: toast, SH: SH, combo: combo, shortMap: shortMap };
function usersHtml() {
  return '<div class="r7-pane-h"><h2>Userscripts</h2><p>Small scripts that run on matching pages inside Syndicate. They stay on this page and run when the address matches.</p></div>' +
    '<div class="r7-card"><div class="r7-form2"><input class="r7-in" id="r7-us-name" placeholder="Name (for example: Dark YouTube)"><input class="r7-in" id="r7-us-match" placeholder="URL match (for example: *youtube.com*)" value="*"></div>' +
    '<textarea class="r7-ta" id="r7-us-code" placeholder="// JavaScript. Example: document.body.style.background = \'#111\';" spellcheck="false"></textarea>' +
    '<div class="r7-row-btns"><button type="button" class="r7-btn primary" data-r7us-add>Save script</button><span style="flex:1"></span><button type="button" class="r7-btn" data-r7us-clear>Remove all</button></div></div>' +
    '<div class="r7-card r7-list" id="r7-us-list"></div>';
}
function drawUsers(panel) {
  var host = q("#r7-us-list", panel); if (!host) return;
  var list = get("userscripts", []); if (!Array.isArray(list)) list = [];
  if (!list.length) { host.innerHTML = '<div class="r7-empty"><b>No userscripts yet</b><span>Add a script above. It runs on pages whose address matches.</span></div>'; return; }
  host.innerHTML = list.map(function (s, i) {
    return '<div class="r7-li"><div class="r7-li-t"><b>' + esc(s.name || "Userscript") + '</b><small>' + esc(s.match || "*") + " \u00b7 " + String(s.code || "").length + ' chars</small></div><div class="r7-li-a"><button type="button" class="r7-btn" data-r7us-run="' + i + '">Run on this page</button><button type="button" class="r7-btn danger" data-r7us-rm="' + i + '">Remove</button></div></div>';
  }).join("");
}
function runScript(s) {
  var fr = q("#viewport .pane.active iframe"); if (!fr) { toast("Open a web page first"); return; }
  try { fr.contentWindow.eval(s.code); toast("Ran: " + (s.name || "Userscript")); } catch (e) { toast("Script error: " + (e && e.message ? e.message : e)); }
}
function renderPanel(panel, tab) {
  panel.hidden = tab === "my"; panel.setAttribute("data-r7tab", tab);
  if (tab === "users") { panel.innerHTML = usersHtml(); drawUsers(panel); }
  else if (tab === "keys") { panel.innerHTML = '<div id="r7-sk-mount"></div>'; if (window.__r7keys) window.__r7keys.mount(panel); }
  else panel.innerHTML = "";
}
function showTab(cp, tab) {
  cp.__r7tab = tab;
  var wrap = q(".ex-wrap", cp), panel = q(".r7-xpanel", cp), nav = q(".ex-panel", cp);
  if (!wrap) return;
  if (!panel) { panel = document.createElement("div"); panel.className = "r7-xpanel"; wrap.parentNode.insertBefore(panel, wrap.nextSibling); }
  qa(".cp-nav", cp).forEach(function (a) { a.classList.toggle("sel", a.getAttribute("data-zact") === tab); });
  qa(".r7-xtab", cp).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-r7tab") === tab); });
  wrap.hidden = tab !== "my"; if (nav && tab !== "my") nav.hidden = true;
  renderPanel(panel, tab);
}
window.__r7ext.showTab = showTab;
function ensure(cp) {
  if (!cp || cp.__r7ready) return;
  cp.__r7ready = 1;
  var content = q(".cp-content", cp), wrap = q(".ex-wrap", cp); if (!content || !wrap) return;
  var bar = document.createElement("div"); bar.className = "r7-xtabs"; bar.setAttribute("role", "tablist");
  bar.innerHTML = '<button type="button" class="r7-xtab on" role="tab" data-r7tab="my">My extensions</button><button type="button" class="r7-xtab" role="tab" data-r7tab="users">Userscripts</button><button type="button" class="r7-xtab" role="tab" data-r7tab="keys">Keyboard shortcuts</button>';
  content.insertBefore(bar, content.firstChild);
  showTab(cp, "my");
}
document.addEventListener("click", function (ev) {
  var t = ev.target; if (!t || !t.closest) return;
  var cp = t.closest(".z-ext"); if (!cp) return;
  var nav = t.closest(".cp-nav[data-zact]");
  if (nav) { var za = nav.getAttribute("data-zact"); if (za === "users" || za === "keys" || za === "my") { ev.preventDefault(); ev.stopImmediatePropagation(); showTab(cp, za); } return; }
  var tab = t.closest(".r7-xtab"); if (tab) { ev.preventDefault(); showTab(cp, tab.getAttribute("data-r7tab")); return; }
  var panel = t.closest(".r7-xpanel"); if (!panel) return;
  if (t.closest("[data-r7us-add]")) {
    var name = (q("#r7-us-name", panel).value || "").trim() || "Userscript", match = (q("#r7-us-match", panel).value || "").trim() || "*", code = q("#r7-us-code", panel).value || "";
    if (!code.trim()) { toast("Add some code first"); return; }
    var list = get("userscripts", []); if (!Array.isArray(list)) list = [];
    list.unshift({ id: Date.now().toString(36), name: name, match: match, code: code }); set("userscripts", list);
    q("#r7-us-name", panel).value = ""; q("#r7-us-code", panel).value = ""; drawUsers(panel); toast("Userscript saved: " + name); return;
  }
  if (t.closest("[data-r7us-clear]")) { set("userscripts", []); drawUsers(panel); toast("Userscripts removed"); return; }
  var rm = t.closest("[data-r7us-rm]"); if (rm) { var l2 = get("userscripts", []); l2.splice(Number(rm.getAttribute("data-r7us-rm")), 1); set("userscripts", l2); drawUsers(panel); return; }
  var run = t.closest("[data-r7us-run]"); if (run) { var l3 = get("userscripts", []); runScript(l3[Number(run.getAttribute("data-r7us-run"))] || {}); }
}, true);
setInterval(function () {
  try { var cps = qa(".cp.z-ext"); for (var i = 0; i < cps.length; i++) { ensure(cps[i]); if (cps[i].__r7tab === "users") { var h = q("#r7-us-list", cps[i]); if (h && !h.children.length) drawUsers(cps[i]); } } } catch (e) {}
}, 240);
setTimeout(function () { var cps = qa(".cp.z-ext"); for (var i = 0; i < cps.length; i++) ensure(cps[i]); }, 400);
})();
