// Syndicate small fixes loaded after the Chrome layer:
// 1. New Tab shortcuts: editable list (Apps, Games, AI, Extensions, Cloud, Bookmarks by
//    default) plus an "Edit shortcuts" button. Rendered with .syn-sc so the older
//    ui.js "pinned shortcuts only" loop does not remove the custom entries.
// 2. Bookmarks bar: hidden by default; it opens by itself when you bookmark a page.
(function () {
  "use strict";
  var LS = window.localStorage;
  function get(k, d) { try { var v = LS.getItem("syndicate." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { LS.setItem("syndicate." + k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function chev() { return window.SyndChrome || null; }
  function go(u) { var c = chev(); if (c && c.go) { c.go(u); return; } var b = document.getElementById("urlbar"); if (!b) return; b.value = u; b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }
  function toast(m) { var c = chev(); if (c && c.toast) c.toast(m); }

  // ---- style for the editable shortcut tiles ---------------------------------
  if (!document.getElementById("synd-fix-css")) {
    var st = document.createElement("style");
    st.id = "synd-fix-css";
    st.textContent =
      ".ntp .ntp-shortcuts .syn-sc{width:94px;display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 4px;border:0;border-radius:14px;background:transparent;color:var(--ch-text);font-size:12.5px;cursor:pointer;transition:background-color .14s ease;font-family:inherit;line-height:1.2;text-align:center}" +
      ".ntp .ntp-shortcuts .syn-sc:hover{background:var(--ch-hover)}" +
      ".ntp .ntp-shortcuts .syn-sc .sc-ic{width:48px!important;height:48px!important;border-radius:50%!important;display:grid;place-items:center;background:var(--cr-field,rgba(255,255,255,.08))!important;font-size:19px;font-weight:600;transition:transform .18s cubic-bezier(.34,1.4,.64,1),background-color .14s ease}" +
      ".ntp .ntp-shortcuts .syn-sc:hover .sc-ic{transform:translateY(-2px);background:var(--ch-pill)!important}" +
      ".ntp .ntp-shortcuts .syn-sc .sc-ic .ic{width:22px;height:22px}" +
      ".ntp .ntp-shortcuts .syn-sc.syn-add .sc-ic{border:1px dashed var(--ch-sep);background:transparent!important}" +
      ".ntp .ntp-shortcuts .syn-sc.syn-add:hover .sc-ic{background:var(--ch-hover)!important}" +
      "#syn-sh-modal{position:fixed;inset:0;z-index:130;display:grid;place-items:center;background:rgba(0,0,0,.55);backdrop-filter:blur(2px);animation:synFade .16s ease both}" +
      "#syn-sh-modal .syn-dlg{width:min(92vw,460px);max-height:84vh;overflow:auto;padding:22px;border-radius:24px;background:var(--ch-surface,#202124);color:var(--ch-text,#e8eaed);box-shadow:0 24px 60px rgba(0,0,0,.55);font:400 14px/1.45 system-ui,'Segoe UI',Roboto,sans-serif}" +
      "#syn-sh-modal h3{margin:0 0 6px;font-size:20px;font-weight:500}" +
      "#syn-sh-modal p.syn-sub{margin:0 0 14px;font-size:13px;color:var(--ch-text2,#9aa0a6)}" +
      "#syn-sh-modal .syn-row{display:flex;align-items:center;gap:8px;margin-bottom:8px}" +
      "#syn-sh-modal .syn-row .syn-in{flex:1 1 0;min-width:0;height:40px;padding:0 12px;border:1px solid var(--ch-sep,rgba(255,255,255,.16));border-radius:10px;background:transparent;color:inherit;font:inherit;outline:none}" +
      "#syn-sh-modal .syn-row .syn-in:focus{border-color:var(--ch-blue,#8ab4f8)}" +
      "#syn-sh-modal .syn-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}" +
      "#syn-sh-modal .syn-btn{height:38px;padding:0 18px;border-radius:19px;border:1px solid var(--ch-sep,rgba(255,255,255,.16));background:transparent;color:var(--ch-blue,#8ab4f8);font:500 13.5px inherit;cursor:pointer}" +
      "#syn-sh-modal .syn-btn:hover{background:var(--ch-hover,rgba(255,255,255,.08))}" +
      "#syn-sh-modal .syn-btn.primary{background:var(--ch-blue-solid,#1a73e8);border-color:transparent;color:#fff}" +
      "#syn-sh-modal .syn-btn.danger{color:#f28b82;padding:0 12px}" +
      "#syn-sh-modal .syn-row .syn-in[data-k=url]{flex:1.6 1 0}";
    document.head.appendChild(st);
  }

  // ---- New Tab shortcuts ------------------------------------------------------
  var COLORS = ["#1a73e8", "#d93025", "#188038", "#f29900", "#9334e6", "#12b5cb", "#e8710a", "#c2185b"];
  var DEFAULTS = [
    { label: "Apps", url: "syndicate://apps", icon: "apps" },
    { label: "Games", url: "syndicate://games", icon: "games" },
    { label: "AI", url: "syndicate://ai", icon: "spark" },
    { label: "Extensions", url: "syndicate://extensions", icon: "ext" },
    { label: "Cloud", url: "syndicate://cloud", icon: "cloud" },
    { label: "Bookmarks", url: "syndicate://bookmarks", icon: "bookmark" }
  ];
  var ICONS = { apps: "apps", games: "games", spark: "spark", ext: "ext", cloud: "cloud", bookmark: "bookmark", settings: "settings", history: "history", home: "home", search: "search", code: "code", key: "key", tor: "tor", star: "star", add: "add", person: "person", shield: "shield", cookie: "cookie" };
  function saved() { var a = get("ntpShortcuts", null); return Array.isArray(a) ? a : null; }
  function list() { return saved() || DEFAULTS; }
  function iconHtml(s, i) {
    if (s.icon && ICONS[s.icon]) return '<svg class="ic"><use href="#i-' + ICONS[s.icon] + '"/></svg>';
    var ch = esc(((s.label || "?").trim().charAt(0) || "?").toUpperCase());
    return '<span style="color:#fff;background:' + COLORS[i % COLORS.length] + ';width:48px;height:48px;border-radius:50%;display:grid;place-items:center">' + ch + "</span>";
  }
  function tile(s, i) {
    return '<button type="button" class="syn-sc" data-url="' + esc(s.url) + '"><span class="sc-ic">' + iconHtml(s, i) + "</span>" + esc(s.label) + "</button>";
  }
  function drawWrap(wrap, data) {
    wrap.innerHTML = data.map(tile).join("") +
      '<button type="button" class="syn-sc syn-add" data-shortcut-edit="1" title="Edit shortcuts"><span class="sc-ic"><svg class="ic"><use href="#i-add"/></svg></span>Edit shortcuts</button>' +
      '<span data-ai-shortcut="1" hidden style="display:none"></span>';
    wrap.dataset.fxSig = JSON.stringify(data);
    wrap.dataset.fxKind = saved() ? "custom" : "default";
  }
  function ensureShortcuts() {
    var wrap = document.querySelector("#viewport .pane.active .ntp .ntp-shortcuts");
    if (!wrap) return;
    var data = list();
    var sig = JSON.stringify(data);
    var kind = saved() ? "custom" : "default";
    if (wrap.dataset.fxSig === sig && wrap.dataset.fxKind === kind && wrap.querySelector(".syn-sc")) return;
    drawWrap(wrap, data);
  }
  function editor() {
    var old = document.getElementById("syn-sh-modal"); if (old) old.remove();
    var data = list().map(function (s) { return { label: s.label || "", url: s.url || "", icon: s.icon || "" }; });
    var modal = document.createElement("div"); modal.id = "syn-sh-modal";
    function draw() {
      modal.innerHTML = '<div class="syn-dlg" role="dialog" aria-modal="true" aria-label="Edit shortcuts"><h3>Edit shortcuts</h3>' +
        '<p class="syn-sub">Shortcuts show on the New Tab page. Type a name and a web address.</p>' +
        '<div class="syn-sh-list"></div>' +
        '<div style="margin:10px 0 2px"><button type="button" class="syn-btn" data-add>+ Add shortcut</button></div>' +
        '<div class="syn-actions"><button type="button" class="syn-btn" data-reset>Restore defaults</button><button type="button" class="syn-btn primary" data-done>Done</button></div></div>';
      var host = modal.querySelector(".syn-sh-list");
      data.forEach(function (s, i) {
        var r = document.createElement("div"); r.className = "syn-row";
        r.innerHTML = '<input class="syn-in" placeholder="Name" data-k="label" value="' + esc(s.label) + '" aria-label="Shortcut name"><input class="syn-in" placeholder="Web address" data-k="url" value="' + esc(s.url) + '" aria-label="Shortcut address"><button type="button" class="syn-btn danger" data-rm title="Remove shortcut" aria-label="Remove shortcut">&#x2715;</button>';
        r.querySelector('[data-k="label"]').addEventListener("input", function (e) { data[i].label = e.target.value; });
        r.querySelector('[data-k="url"]').addEventListener("input", function (e) { data[i].url = e.target.value; });
        r.querySelector("[data-rm]").addEventListener("click", function () { data.splice(i, 1); draw(); });
        host.appendChild(r);
      });
      modal.querySelector("[data-add]").addEventListener("click", function () {
        data.push({ label: "", url: "", icon: "" }); draw();
        var ins = modal.querySelectorAll(".syn-sh-list .syn-in"); if (ins.length) ins[ins.length - 2].focus();
      });
      modal.querySelector("[data-reset]").addEventListener("click", function () {
        set("ntpShortcuts", null); modal.remove(); ensureShortcuts(); toast("Shortcuts restored");
      });
      modal.querySelector("[data-done]").addEventListener("click", function () {
        var out = data.filter(function (s) { return (s.label || "").trim() && (s.url || "").trim(); }).map(function (s) {
          var o = { label: s.label.trim(), url: s.url.trim() };
          if (s.icon && ICONS[s.icon]) o.icon = s.icon;
          return o;
        });
        set("ntpShortcuts", out.length ? out : null);
        modal.remove(); ensureShortcuts(); toast("Shortcuts saved");
      });
    }
    draw();
    modal.addEventListener("click", function (ev) { if (ev.target === modal) modal.remove(); });
    document.addEventListener("keydown", function esc2(ev) { if (ev.key === "Escape") { modal.remove(); document.removeEventListener("keydown", esc2, true); } }, true);
    document.body.appendChild(modal);
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var ed = t.closest("[data-shortcut-edit]");
    if (ed) { ev.preventDefault(); ev.stopPropagation(); editor(); return; }
    var sc = t.closest(".ntp .ntp-shortcuts .syn-sc[data-url]");
    if (sc) { ev.preventDefault(); ev.stopPropagation(); var u = sc.getAttribute("data-url"); if (u) go(u); }
  }, true);

  // ---- bookmarks bar: hidden by default, opens when a bookmark is added --------
  (function initBar() {
    var s = get("settings", {}); if (!s || typeof s !== "object") s = {};
    var bms = get("bookmarks", []); if (!Array.isArray(bms)) bms = [];
    if (get("bmPolicy", 0) !== 1) {
      // One-time default for existing and new profiles: the bar starts hidden.
      s.bookmarksBar = false; set("settings", s); set("bmPolicy", 1);
    }
    var count = bms.length;
    setInterval(function () {
      var arr = get("bookmarks", []); if (!Array.isArray(arr)) arr = [];
      if (arr.length > count) {
        var st2 = get("settings", {}); if (!st2 || typeof st2 !== "object") st2 = {};
        if (st2.bookmarksBar !== true) { st2.bookmarksBar = true; set("settings", st2); toast("Bookmarks bar shown"); }
      }
      count = arr.length;
    }, 300);
  })();

  setInterval(ensureShortcuts, 180);
  setTimeout(ensureShortcuts, 100);
})();
