// Extensions that come from the Chrome Web Store often keep "__MSG_extName__"
// in manifest.json and the real name in _locales/*/messages.json. Sapphire loads
// those messages, so resolve the placeholders everywhere the browser shows an
// extension name: the extensions menu, pinned buttons, the Extensions page rows,
// and install toasts. Message keys are matched without case, like Chrome does.
(function () {
  function readCache() { try { return JSON.parse(localStorage.getItem("syndicate.extMsgs") || "{}") || {}; } catch (e) { return {}; } }
  function writeCache(c) { try { localStorage.setItem("syndicate.extMsgs", JSON.stringify(c)); } catch (e) {} }

  function getSapphire() {
    try {
      var sym = Symbol.for("controller frame handle");
      var list = document.querySelectorAll("iframe");
      for (var i = 0; i < list.length; i++) {
        var fr = list[i][sym];
        if (!fr || !fr.getPlugin) continue;
        var p = fr.getPlugin("sapphire");
        if (p && p.sapphire) return p.sapphire;
      }
    } catch (e) {}
    return null;
  }

  // Merge every message map we can find for an extension into one lower-case table.
  function plainMessages(map) {
    var out = {};
    if (!map || typeof map !== "object") return out;
    for (var k in map) {
      var v = map[k];
      var m = v && typeof v === "object" ? v.message : v;
      if (typeof m === "string") out[String(k).toLowerCase()] = m;
    }
    return out;
  }
  function messagesOf(s, id) {
    var out = {};
    var cache = readCache();
    if (cache[id]) for (var k in cache[id]) out[k] = cache[id][k];
    if (!s) return out;
    try {
      var st = s.registry && s.registry.get ? s.registry.get(id) : null;
      if (st) {
        if (st.messages) for (var a in plainMessages(st.messages)) out[a] = plainMessages(st.messages)[a];
        for (var p in st) {
          if (p === "messages") continue;
          var val = st[p];
          if (val && typeof val === "object" && !Array.isArray(val)) {
            var pm = plainMessages(val);
            for (var b in pm) if (!(b in out)) out[b] = pm[b];
          }
        }
      }
    } catch (e) {}
    try {
      var list = s.getInstalledExtensions() || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id !== id) continue;
        var mm = plainMessages(list[i].messages || (list[i].manifest && list[i].manifest.messages));
        for (var c in mm) if (!(c in out)) out[c] = mm[c];
      }
    } catch (e) {}
    if (!cache[id] && Object.keys(out).length) { cache[id] = out; writeCache(cache); }
    return out;
  }

  // Read _locales messages from Sapphire's file store (used when no page frame exists yet).
  function fillFromFiles(id) {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open("sapphire_extensions");
        req.onerror = function () { resolve(false); };
        req.onsuccess = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains("extension_files")) { resolve(false); return; }
          try {
            var g = db.transaction("extension_files", "readonly").objectStore("extension_files").getAll();
            g.onerror = function () { resolve(false); };
            g.onsuccess = function () {
              var rows = g.result || [];
              var found = {};
              rows.forEach(function (row) {
                if (!row || typeof row !== "object") return;
                var path = String(row.path || row.name || row.file || row.key || "");
                if (path.indexOf("_locales") < 0 || path.indexOf("messages.json") < 0) return;
                var owner = String(row.extId || row.extensionId || row.id || "");
                if (owner && owner !== id) return;
                var data = row.data != null ? row.data : row.content != null ? row.content : row.value;
                var text = "";
                try {
                  if (typeof data === "string") text = data;
                  else if (data instanceof ArrayBuffer) text = new TextDecoder().decode(new Uint8Array(data));
                  else if (data && data.buffer instanceof ArrayBuffer) text = new TextDecoder().decode(new Uint8Array(data));
                  else if (data && typeof data === "object" && !(data instanceof ArrayBuffer)) text = JSON.stringify(data);
                } catch (e) { return; }
                if (!text || text.indexOf('"message"') < 0) return;
                try {
                  var pm = plainMessages(JSON.parse(text));
                  for (var k in pm) if (path.indexOf("/en/") >= 0 || path.indexOf("/en_") >= 0 || !(k in found)) found[k] = pm[k];
                } catch (e) {}
              });
              if (Object.keys(found).length) {
                var cache = readCache();
                cache[id] = found;
                writeCache(cache);
                resolve(true);
              } else resolve(false);
            };
          } catch (e) { resolve(false); }
        };
      } catch (e) { resolve(false); }
    });
  }

  function pickName(msgs) {
    var keys = Object.keys(msgs);
    var i, k;
    // Chrome Web Store manifests use appNameChrome for the name; older
    // extensions use extName. When both exist, appNameChrome is the name.
    var pref = ["appnamechrome", "appnamefirefox", "appnameedge", "extensionname", "appname", "extname", "name"];
    for (i = 0; i < pref.length; i++) {
      for (k = 0; k < keys.length; k++) if (keys[k].indexOf(pref[i]) >= 0 && msgs[keys[k]] && !/__MSG_/i.test(msgs[keys[k]])) return msgs[keys[k]];
    }
    for (k = 0; k < keys.length; k++) if (keys[k].indexOf("name") >= 0 && msgs[keys[k]] && !/__MSG_/i.test(msgs[keys[k]])) return msgs[keys[k]];
    return "";
  }
  function pickDesc(msgs) {
    var keys = Object.keys(msgs);
    var pref = ["extdescription", "extensiondescription", "appdescription", "description", "shortdescription", "desc"];
    for (var i = 0; i < pref.length; i++) {
      for (var k = 0; k < keys.length; k++) {
        if (keys[k] === pref[i] || keys[k].indexOf(pref[i]) >= 0) {
          var v = msgs[keys[k]];
          if (v && !/__MSG_/i.test(v)) return v;
        }
      }
    }
    // Store manifests like appNameChrome + extName keep the description in extName.
    if (msgs.extname && (msgs.appnamechrome || msgs.appname) && !/__MSG_/i.test(msgs.extname)) return msgs.extname;
    return "";
  }

  function resolveText(s, id, text) {
    var out = String(text == null ? "" : text);
    if (!/__MSG_/i.test(out)) return out;
    var msgs = messagesOf(s, id);
    var name = pickName(msgs);
    out = out.replace(/__MSG_([A-Za-z0-9_@]+?)__/gi, function (m, k) {
      var lk = String(k).toLowerCase();
      if (msgs[lk]) return msgs[lk];
      if (lk.indexOf("name") >= 0 && !lk.indexOf("desc") && name) return name;
      return m;
    });
    if (/__MSG_/i.test(out) && name) out = out.replace(/__MSG_[A-Za-z0-9_@]+?__/gi, name);
    return out;
  }

  function installed(s) {
    try { return s && s.getInstalledExtensions ? (s.getInstalledExtensions() || []) : []; } catch (e) { return []; }
  }
  function extRecord(s, id) {
    var list = installed(s);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function nameFor(s, id) {
    var rec = extRecord(s, id);
    var raw = rec ? (rec.name || rec.title || "") : "";
    var n = resolveText(s, id, raw);
    if (n && !/__MSG_/i.test(n)) return n;
    var msgs = messagesOf(s, id);
    return pickName(msgs) || "";
  }
  function descFor(s, id) {
    var msgs = messagesOf(s, id);
    var d = pickDesc(msgs);
    if (d) return resolveText(s, id, d);
    var rec = extRecord(s, id);
    var raw = rec ? (rec.description || "") : "";
    var r = resolveText(s, id, raw);
    return /__MSG_/i.test(r) ? "" : r;
  }
  function infoFor(id) {
    var s = getSapphire();
    var rec = extRecord(s, id);
    return {
      name: nameFor(s, id) || "",
      desc: descFor(s, id) || "",
      version: (rec && rec.version) || "",
      enabled: !rec || rec.enabled !== false
    };
  }
  window.__syndExtInfo = infoFor;

  function fix() {
    var s = getSapphire();

    var pins = document.querySelectorAll("#pinned-exts [data-pin-popup]");
    for (var i = 0; i < pins.length; i++) {
      var pid = pins[i].getAttribute("data-pin-popup");
      var ptitle = pins[i].getAttribute("title") || "";
      if (!pid || (!/__MSG_/i.test(ptitle) && ptitle !== pid)) continue;
      var pn = nameFor(s, pid);
      if (pn) pins[i].setAttribute("title", pn);
    }

    var rows = document.querySelectorAll("#viewport .cp .row, #viewport .cp .ex-card");
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var el = row.querySelector("[data-popup], [data-toggle], [data-remove], [data-pin]");
      if (!el) continue;
      var eid = el.getAttribute("data-popup") || el.getAttribute("data-toggle") || el.getAttribute("data-remove") || el.getAttribute("data-pin");
      if (!eid || !/^[a-p]{32}$/.test(eid)) continue;
      var rec = extRecord(s, eid);
      var nm = row.querySelector(".rname");
      var real = nameFor(s, eid);
      if (nm && real && (/__MSG_/i.test(nm.textContent || "") || (nm.textContent || "").indexOf(eid) >= 0)) nm.textContent = real;
      var ds = row.querySelector(".rdesc");
      if (ds) {
        var desc = descFor(s, eid);
        var meta = (rec && rec.version ? "v" + rec.version + " \u00b7 " : "") + (rec ? (rec.enabled === false ? "Off" : "On") : "");
        var next = desc || meta;
        if (next && (ds.textContent || "") !== next && (/__MSG_/i.test(ds.textContent || "") || (ds.textContent || "").indexOf(eid) >= 0 || (rec && rec.version && (ds.textContent || "").indexOf("v" + rec.version) >= 0))) ds.textContent = next;
      }
    }

    var xm = document.querySelectorAll("#ext-menu .xm-row");
    for (var x = 0; x < xm.length; x++) {
      var xid = xm[x].getAttribute("data-id");
      var xname = xm[x].querySelector(".xm-name");
      if (!xid || !xname || !/__MSG_/i.test(xname.textContent || "")) continue;
      var xn = nameFor(s, xid);
      if (xn) { xname.textContent = xn; xm[x].setAttribute("title", xn); }
    }

    var toast = document.getElementById("toast");
    if (toast && !toast.hidden) {
      var tt = toast.textContent || "";
      var m = tt.match(/^Extension installed: ([a-p]{32})$/);
      if (m) {
        var tn = nameFor(s, m[1]);
        if (tn) toast.textContent = "Extension installed: " + tn;
      }
      var m2 = tt.match(/^Extension ([a-p]{6}) added to Syndicate$/);
      if (m2) {
        var all = installed(s);
        for (var j = 0; j < all.length; j++) {
          if (String(all[j].id || "").indexOf(m2[1]) !== 0) continue;
          var rn = nameFor(s, all[j].id);
          if (rn) { toast.textContent = rn + " added to Syndicate"; break; }
        }
      }
    }
    var detail = document.querySelector("#ext-menu .xm-list");
    if (detail) {
      var names = detail.querySelectorAll(".xm-name");
      for (var d = 0; d < names.length; d++) {
        if (!/__MSG_/i.test(names[d].textContent || "")) continue;
        var prow = names[d].closest(".xm-row");
        var did = prow && prow.getAttribute("data-id");
        if (!did) continue;
        var dn = nameFor(s, did);
        if (dn) names[d].textContent = dn;
      }
    }
  }

  // Background pass: when Sapphire is ready and some name is still a placeholder,
  // read _locales/*/messages.json from the extension file store and cache it.
  var filling = false;
  function fillMissing() {
    if (filling) return;
    var s = getSapphire();
    if (!s) return;
    var list = installed(s);
    var todo = [];
    list.forEach(function (e) {
      if (!e || !e.id) return;
      var raw = String(e.name || e.title || "");
      if (/__MSG_/i.test(raw) && !pickName(messagesOf(s, e.id))) todo.push(e.id);
    });
    if (!todo.length) return;
    filling = true;
    var chain = Promise.resolve(false);
    todo.slice(0, 3).forEach(function (id) { chain = chain.then(function () { return fillFromFiles(id); }); });
    chain.then(function () { filling = false; try { fix(); } catch (e) {} }, function () { filling = false; });
  }

  var timer = 0;
  function soon() {
    if (timer) return;
    timer = setTimeout(function () { timer = 0; try { fix(); fillMissing(); } catch (e) {} }, 60);
  }
  var mo = new MutationObserver(soon);
  mo.observe(document.documentElement || document, { childList: true, subtree: true, characterData: true });
  setInterval(soon, 500);
})();
