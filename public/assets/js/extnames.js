// Extensions that come from the Chrome Web Store often keep "__MSG_extName__"
// in manifest.json and the real name in _locales/*/messages.json. Sapphire loads
// those messages, so resolve the placeholders for every place the browser shows
// an extension name: the pinned toolbar buttons, the Extensions page rows, and
// the install toasts (Install by ID and load unpacked).
(function () {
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

  function messagesOf(s, id) {
    try {
      var st = s.registry && s.registry.get ? s.registry.get(id) : null;
      return (st && st.messages) || {};
    } catch (e) { return {}; }
  }

  function resolve(s, id, text) {
    var out = String(text == null ? "" : text);
    if (!/__MSG_/i.test(out)) return out;
    var msgs = messagesOf(s, id);
    out = out.replace(/__MSG_([A-Za-z0-9_@]+?)__/gi, function (m, k) {
      var e = msgs[k] || msgs[k.toLowerCase()];
      return (e && e.message) || m;
    });
    return out;
  }

  function installed(s) {
    try { return s.getInstalledExtensions() || []; } catch (e) { return []; }
  }

  function nameFor(s, id) {
    var list = installed(s);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      var n = resolve(s, id, list[i].name);
      return n && !/__MSG_/i.test(n) ? n : "";
    }
    return "";
  }

  function fix() {
    var s = getSapphire();
    if (!s) return;

    var pins = document.querySelectorAll("#pinned-exts [data-pin-popup]");
    for (var i = 0; i < pins.length; i++) {
      var id = pins[i].getAttribute("data-pin-popup");
      var title = pins[i].getAttribute("title") || "";
      if (!id || (!/__MSG_/i.test(title) && title !== id)) continue;
      var n = nameFor(s, id);
      if (n) pins[i].setAttribute("title", n);
    }

    var rows = document.querySelectorAll("#viewport .cp .row");
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var el = row.querySelector("[data-popup], [data-toggle], [data-remove], [data-pin]");
      if (!el) continue;
      var eid = el.getAttribute("data-popup") || el.getAttribute("data-toggle") || el.getAttribute("data-remove") || el.getAttribute("data-pin");
      if (!eid || !/^[a-p]{32}$/.test(eid)) continue;
      var nm = row.querySelector(".rname");
      if (nm && /__MSG_/i.test(nm.textContent || "")) {
        var real = nameFor(s, eid);
        if (real) nm.textContent = real;
      }
      var ds = row.querySelector(".rdesc");
      if (ds && /__MSG_/i.test(ds.textContent || "")) ds.textContent = resolve(s, eid, ds.textContent);
    }

    var toast = document.getElementById("toast");
    if (toast && !toast.hidden) {
      var tt = toast.textContent || "";
      var m = tt.match(/^Extension installed: ([a-p]{32})$/);
      if (m) {
        var tn = nameFor(s, m[1]);
        if (tn) toast.textContent = "Extension installed: " + tn;
      }
      // "Install by ID" uses a placeholder name ("Extension " + 6 ID letters).
      // Swap it for the real name of the extension that was just installed.
      var m2 = tt.match(/^Extension ([a-p]{6}) added to Syndicate$/);
      if (m2) {
        var all = installed(s);
        for (var j = 0; j < all.length; j++) {
          if (String(all[j].id || "").indexOf(m2[1]) !== 0) continue;
          var rn = nameFor(s, all[j].id);
          if (rn) { toast.textContent = rn + " added to Syndicate"; break; }
        }
      }
      var m3 = tt.match(/^([a-p]{32}) added to Syndicate$/);
      if (m3) {
        var rn3 = nameFor(s, m3[1]);
        if (rn3) toast.textContent = rn3 + " added to Syndicate";
      }
    }
  }

  var timer = 0;
  function soon() {
    if (timer) return;
    timer = setTimeout(function () { timer = 0; try { fix(); } catch (e) {} }, 60);
  }
  var mo = new MutationObserver(soon);
  mo.observe(document.documentElement || document, { childList: true, subtree: true, characterData: true });
  setInterval(soon, 500);
})();
