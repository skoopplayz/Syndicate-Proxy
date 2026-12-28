/* Round 11: downloads history, download link handling and the Downloads page. */
(function () {
  "use strict";
  var R = window.__r11; if (!R || R.dl) return; R.dl = 1;
  var doc = document, DK = "syndicate.downloads";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function getDl() { try { var a = JSON.parse(localStorage.getItem(DK) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function setDl(a) { try { localStorage.setItem(DK, JSON.stringify(a.slice(0, 100))); } catch (e) {} }
  R.dlGet = getDl; R.dlSet = setDl;
  function fmtSize(n) { if (!n || n < 0) return ""; var u = ["B", "KB", "MB", "GB"], i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return (i ? n.toFixed(1) : n) + " " + u[i]; }
  function when(t) { var ms = Date.now() - (t || 0); if (ms < 60000) return "Just now"; if (ms < 3600000) return Math.floor(ms / 60000) + " min ago"; if (ms < 86400000) return Math.floor(ms / 3600000) + " h ago"; return new Date(t).toLocaleDateString(); }
  function origUrl(href) {
    try {
      var u = new URL(href, location.href);
      if (u.origin !== location.origin) return u.href;
      var m = /^\/~\/sj\/[^/]+\/[^/]+\/(.+)$/.exec(u.pathname);
      if (!m) return u.href;
      var b = m[1].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
      return decodeURIComponent(atob(b).split("").map(function (c) { return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2); }).join(""));
    } catch (e) { return href; }
  }
  function hostOf(u) { try { return new URL(u, location.href).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  function addDl(x) { var a = getDl(); a.unshift(x); setDl(a); }

  var DL_EXT = /\.(zip|rar|7z|exe|msi|apk|dmg|deb|rpm|tgz|tar\.gz|iso|xpi|crx)(\?|#|$)/i;
  function onLink(ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null; if (!a || a.hasAttribute("data-r11tmp")) return;
    var href = a.href || "", dl = a.hasAttribute("download"), orig = origUrl(href);
    if (!dl && !DL_EXT.test(orig)) return;
    var name = a.getAttribute("download") || "";
    if (/^(blob:|data:)/i.test(href)) { if (dl) addDl({ name: name || "download", url: href.slice(0, 200), host: hostOf(orig), size: 0, time: Date.now(), ok: true }); return; }
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    try { name = name || decodeURIComponent((new URL(orig, location.href).pathname.split("/").pop() || "")); } catch (e) {}
    name = name || "download";
    R.toast("Downloading " + name + "…");
    fetch(href, { credentials: "include" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.blob().then(function (b) { return { b: b, len: +r.headers.get("content-length") || b.size }; });
    }).then(function (x) {
      var burl = URL.createObjectURL(x.b);
      var t = doc.createElement("a"); t.href = burl; t.download = name; t.setAttribute("data-r11tmp", "1"); t.style.display = "none";
      doc.body.appendChild(t); t.click(); t.remove();
      setTimeout(function () { URL.revokeObjectURL(burl); }, 60000);
      addDl({ name: name, url: orig || href, host: hostOf(orig || href), size: x.len, time: Date.now(), ok: true });
      R.toast("Downloaded " + name);
    }).catch(function (e) {
      addDl({ name: name, url: orig || href, host: hostOf(orig || href), size: 0, time: Date.now(), ok: false, err: String(e && e.message || e) });
      R.toast("Download failed: " + name);
    });
  }
  doc.addEventListener("click", onLink, true);
  if (R.frameHooks) R.frameHooks.push(function (d) { d.addEventListener("click", onLink, true); });

  function copyText(s) {
    function fb() {
      try { var t = doc.createElement("textarea"); t.value = s; t.style.cssText = "position:fixed;left:-9999px;top:0"; doc.body.appendChild(t); t.focus(); t.select(); var ok = doc.execCommand("copy"); t.remove(); R.toast(ok ? "Link copied" : "Copy failed"); } catch (e) { R.toast("Copy failed"); }
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(s).then(function () { R.toast("Link copied"); }, fb); return; } } catch (e) {}
    fb();
  }
  R.copyText = copyText;

  function dlHtml(list) {
    var h = '<div class="r11-dlhead"><h1>Downloads</h1><button type="button" data-dl="clear"' + (list.length ? "" : " disabled") + '>Clear all</button></div>';
    if (!list.length) return h + '<div class="r11-dlempty"><b>No downloads yet</b>Files you download from pages appear here.</div>';
    h += '<div class="r11-dllist">';
    list.forEach(function (x, i) {
      var nm = x.name || "download", ext = (nm.split(".").pop() || "file").slice(0, 4);
      var sub = (x.host ? x.host + " · " : "") + (x.ok === false ? (x.err || "Failed") : (fmtSize(x.size) || "Saved")) + " · " + when(x.time);
      h += '<div class="r11-dlrow"><span class="r11-dlic">' + esc(ext) + '</span><div class="r11-dlmain"><div class="r11-dlname" title="' + esc(nm) + '">' + esc(nm) + '</div><div class="r11-dlsub' + (x.ok === false ? " r11-dlbad" : "") + '">' + esc(sub) + '</div></div>' +
        '<button type="button" data-dl="open" data-i="' + i + '">Open</button><button type="button" data-dl="copy" data-i="' + i + '">Copy link</button><button type="button" class="r11-dlrm" data-dl="remove" data-i="' + i + '" aria-label="Remove ' + esc(nm) + '">Remove</button></div>';
    });
    return h + '</div>';
  }
  function invalidate() { var h = doc.querySelector("#viewport .pane.active .r11-dlpage"); if (h) h.__sig = "\u0000"; }
  R.dlInvalidate = invalidate;

  doc.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest(".r11-dlpage [data-dl]") : null; if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    var act = b.getAttribute("data-dl"), list = getDl(), i = +b.getAttribute("data-i"), x = list[i];
    if (act === "clear") { setDl([]); R.toast("Downloads cleared"); invalidate(); }
    else if (act === "remove") { list.splice(i, 1); setDl(list); invalidate(); }
    else if (x && act === "copy") copyText(x.url || "");
    else if (x && act === "open") { var nb = doc.getElementById("newtab"); if (nb) nb.click(); setTimeout(function () { R.go(x.url); }, 60); }
  }, true);

  function tickDl() {
    try {
      var b = doc.getElementById("urlbar"), u = b ? String(b.value || "").trim().replace(/\/+$/, "") : "";
      if (u !== "syndicate://downloads") return;
      var p = doc.querySelector("#viewport .pane.active"); if (!p) return;
      var page = p.querySelector(".page"); if (!page) return;
      var host = page.querySelector(".r11-dlpage");
      if (!host) { page.innerHTML = ""; page.className = "page"; host = doc.createElement("div"); host.className = "r11-dlpage"; page.appendChild(host); host.__sig = "\u0000"; }
      var sig = JSON.stringify(getDl());
      if (host.__sig !== sig) { host.__sig = sig; host.innerHTML = dlHtml(getDl()); }
      if (R.brand) R.brand(p, "Downloads");
    } catch (e) {}
  }
  setInterval(tickDl, 320);
  setTimeout(tickDl, 60);
})();
