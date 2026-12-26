// Site controls: lock icon in the address bar + certificate viewer popup.
(function () {
  var style = document.createElement("style");
  style.textContent = '#site-ctl.lock-ok .ic{color:#1a73e8}' +
    '#site-ctl.lock-bad .ic{color:#d93025}' +
    '#site-info{position:fixed;z-index:60;width:360px;max-width:calc(100vw - 16px);background:var(--cr-card,#fff);color:var(--cr-text,#202124);border:1px solid var(--cr-border,#dadce0);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.28);padding:14px 16px;font:13px/1.45 system-ui,Segoe UI,Roboto,sans-serif}' +
    '#site-info .si-head{display:flex;gap:10px;align-items:center;font-size:14px;font-weight:600;margin-bottom:4px}' +
    '#site-info .si-head .ic{width:20px;height:20px}' +
    '#site-info .si-host{color:var(--cr-sub,#5f6368);font-size:12px;margin-bottom:10px;word-break:break-all}' +
    '#site-info .si-sec{border-top:1px solid var(--cr-border,#e8eaed);margin-top:10px;padding-top:10px;font-weight:600;font-size:13px}' +
    '#site-info dl{margin:8px 0 0;display:grid;grid-template-columns:auto 1fr;gap:4px 10px}' +
    '#site-info dt{color:var(--cr-sub,#5f6368)}#site-info dd{margin:0;word-break:break-word}' +
    '#site-info .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;word-break:break-all}' +
    '#site-info .si-err{color:#d93025;margin-top:8px}';
  document.head.appendChild(style);

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function url() { var u = document.getElementById("urlbar"); return u ? (u.value || "").trim() : ""; }
  var btn = document.getElementById("site-ctl");
  if (!btn) return;
  var lastKind = "";
  function setKind(kind) {
    if (kind === lastKind) return;
    lastKind = kind;
    btn.classList.toggle("lock-ok", kind === "https");
    btn.classList.toggle("lock-bad", kind === "http");
    var id = kind === "https" ? "lock" : kind === "http" ? "info" : "tune";
    btn.innerHTML = '<svg class="ic"><use href="#i-' + id + '"/></svg>';
    btn.title = kind === "https" ? "Connection is secure" : kind === "http" ? "Connection is not secure" : "Site information";
  }
  function update() {
    var u = url();
    if (/^https:\/\//i.test(u)) setKind("https");
    else if (/^http:\/\//i.test(u)) setKind("http");
    else setKind("internal");
  }
  setInterval(update, 300);
  update();

  var pop = null;
  function close() { if (pop) { pop.remove(); pop = null; } }
  function fmt(d) { if (!d) return "—"; var t = new Date(d); return isNaN(t) ? d : t.toLocaleString(); }
  function by(obj) { return [obj && obj.O, obj && obj.CN].filter(Boolean).join(", ") || "—"; }
  function show() {
    close();
    var u = url();
    var internal = !/^https?:\/\//i.test(u);
    if (internal) { pop = null; return; }
    var host = "";
    try { host = new URL(u).hostname; } catch (e) {}
    var secure = /^https:\/\//i.test(u);
    pop = document.createElement("div");
    pop.id = "site-info";
    pop.innerHTML = '<div class="si-head"><svg class="ic"><use href="#i-' + (secure ? "lock" : "info") + '"/></svg><span>' + (secure ? "Connection is secure" : "Connection is not secure") + '</span></div>' +
      '<div class="si-host">' + esc(host) + '</div>' +
      '<div class="si-sec">' + (secure ? "Certificate" : "This page is not encrypted.") + '</div>' +
      '<div class="si-body">' + (secure ? "Loading certificate…" : "") + '</div>';
    document.body.appendChild(pop);
    var r = btn.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 372)) + "px";
    pop.style.top = (r.bottom + 6) + "px";
    if (!secure) return;
    fetch("/api/tls?u=" + encodeURIComponent(host)).then(function (res) { return res.json().then(function (j) { return { ok: res.ok, j: j }; }); }).then(function (x) {
      if (!pop) return;
      var body = pop.querySelector(".si-body");
      if (!x.ok) { body.innerHTML = '<div class="si-err">Could not read certificate: ' + esc(x.j.error || "unknown error") + '</div>'; return; }
      var c = x.j;
      body.innerHTML = '<dl><dt>Issued to</dt><dd>' + esc(by(c.subject)) + '</dd>' +
        '<dt>Issued by</dt><dd>' + esc(by(c.issuer)) + '</dd>' +
        '<dt>Valid from</dt><dd>' + esc(fmt(c.valid_from)) + '</dd>' +
        '<dt>Valid until</dt><dd>' + esc(fmt(c.valid_to)) + '</dd>' +
        '<dt>Protocol</dt><dd>' + esc(c.protocol || "—") + (c.cipher ? " · " + esc(c.cipher) : "") + '</dd>' +
        '<dt>Trusted</dt><dd>' + (c.authorized ? "Yes" : "No (issuer not trusted)") + '</dd>' +
        '<dt>SHA-256</dt><dd class="mono">' + esc(c.fingerprint256 || "—") + '</dd></dl>' +
        '<div class="si-sec" style="margin-top:12px">Connection</div><dl><dt>Site</dt><dd>' + esc(host) + '</dd><dt>Port</dt><dd>443</dd></dl>';
    }).catch(function (e) {
      if (pop) pop.querySelector(".si-body").innerHTML = '<div class="si-err">Could not read certificate: ' + esc(e.message || e) + '</div>';
    });
  }
  btn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    update();
    if (lastKind === "internal") return;
    if (pop) { close(); return; }
    show();
  });
  document.addEventListener("click", function (ev) { if (pop && !pop.contains(ev.target) && ev.target !== btn && !btn.contains(ev.target)) close(); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") close(); });
})();

// Extensions menu: Chromium-style panel from the toolbar puzzle button.
(function () {
  var style = document.createElement("style");
  style.textContent = '#ext-menu{position:fixed;z-index:61;width:320px;max-width:calc(100vw - 16px);max-height:70vh;overflow:auto;background:var(--cr-card,#fff);color:var(--cr-text,#202124);border:1px solid var(--cr-border,#dadce0);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.28);padding:6px 0;font:13px/1.4 system-ui,Segoe UI,Roboto,sans-serif}' +
    '#ext-menu .xm-head{padding:8px 16px 4px;font-weight:600;font-size:12px;color:var(--cr-sub,#5f6368);text-transform:uppercase;letter-spacing:.4px}' +
    '#ext-menu .xm-row,#ext-menu .xm-manage{display:flex;align-items:center;gap:12px;width:100%;padding:9px 16px;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:left}' +
    '#ext-menu .xm-row:hover,#ext-menu .xm-manage:hover{background:rgba(128,128,128,.12)}' +
    '#ext-menu .xm-ic{width:24px;height:24px;flex:0 0 24px;border-radius:5px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:rgba(128,128,128,.18);font-weight:600;font-size:12px}' +
    '#ext-menu .xm-ic img{width:100%;height:100%;object-fit:cover;display:block}' +
    '#ext-menu .xm-text{display:flex;flex-direction:column;min-width:0}' +
    '#ext-menu .xm-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#ext-menu .xm-ver{font-size:11.5px;color:var(--cr-sub,#5f6368)}' +
    '#ext-menu .xm-sep{height:1px;background:var(--cr-border,#e8eaed);margin:6px 0}' +
    '#ext-menu .xm-empty{padding:10px 16px;color:var(--cr-sub,#5f6368)}' +
    '#ext-menu .xm-manage .ic{width:18px;height:18px}';
  document.head.appendChild(style);
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function go(url) {
    var u = document.getElementById("urlbar");
    if (!u) return;
    u.value = url;
    u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }
  function loadExts() {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open("sapphire_extensions");
        req.onerror = function () { resolve([]); };
        req.onsuccess = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains("extensions")) { resolve([]); return; }
          try {
            var g = db.transaction("extensions", "readonly").objectStore("extensions").getAll();
            g.onsuccess = function () {
              var arr = (g.result || []).map(function (m) {
                var man = m.manifest || {};
                return { id: m.id, name: man.name || m.id || "Extension", version: man.version || "", enabled: m.enabled !== false };
              });
              arr.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
              resolve(arr);
            };
            g.onerror = function () { resolve([]); };
          } catch (e) { resolve([]); }
        };
      } catch (e) { resolve([]); }
    });
  }
  var pop = null, btn = document.getElementById("btn-ext");
  if (!btn) return;
  function close() { if (pop) { pop.remove(); pop = null; } }
  function open() {
    close();
    pop = document.createElement("div");
    pop.id = "ext-menu";
    pop.innerHTML = '<div class="xm-head">Extensions</div><div class="xm-list"><div class="xm-empty">Loading…</div></div><div class="xm-sep"></div>' +
      '<button class="xm-manage"><svg class="ic"><use href="#i-ext"/></svg><span>Manage extensions</span></button>';
    document.body.appendChild(pop);
    var r = btn.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.right - 320, window.innerWidth - 328)) + "px";
    pop.style.top = (r.bottom + 6) + "px";
    pop.querySelector(".xm-manage").addEventListener("click", function () { close(); go("syndicate://extensions"); });
    loadExts().then(function (list) {
      if (!pop) return;
      var host = pop.querySelector(".xm-list");
      if (!list.length) { host.innerHTML = '<div class="xm-empty">No extensions installed.</div>'; return; }
      host.innerHTML = list.map(function (e) {
        var letter = String(e.name || "?").trim().charAt(0).toUpperCase() || "?";
        return '<button class="xm-row" data-id="' + esc(e.id) + '" title="' + esc(e.name) + '"><span class="xm-ic"><img src="/api/store/icon/' + encodeURIComponent(e.id) + '" alt="" onerror="this.parentNode.textContent=\'' + esc(letter) + '\'"></span><span class="xm-text"><span class="xm-name">' + esc(e.name) + '</span><span class="xm-ver">' + (e.version ? "v" + esc(e.version) + " · " : "") + (e.enabled ? "On" : "Off") + '</span></span></button>';
      }).join("");
      host.addEventListener("click", function (ev) {
        var row = ev.target.closest ? ev.target.closest(".xm-row") : null;
        if (!row) return;
        close();
        go("syndicate://extensions");
      });
    });
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t && (t === btn || (t.closest && t.closest("#btn-ext")))) {
      ev.preventDefault();
      ev.stopPropagation();
      if (pop) close(); else open();
      return;
    }
    if (pop && !pop.contains(t)) close();
  }, true);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") close(); });
})();
