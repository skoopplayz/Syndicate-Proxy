/* Round 11: page source viewer (Ctrl+U) at syndicate://source. */
(function () {
  "use strict";
  var R = window.__r11; if (!R || R.sourcePage) return; R.sourcePage = 1;
  var doc = document;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function srcHtml() {
    var o = {}; try { o = JSON.parse(sessionStorage.getItem("syndicate.viewSource") || "{}") || {}; } catch (e) {}
    var html = String(o.html || ""), cut = html.length > 400000;
    if (cut) html = html.slice(0, 400000) + "\n\n… output cut at 400,000 characters.";
    return '<div class="r11-srcpage"><h1>Page source</h1><p>' + esc(o.url || "") + " · " + html.length.toLocaleString() + ' characters · HTML as rewritten for the proxy</p><div class="r11-srcbar"><button type="button" data-r11src="copy">Copy HTML</button><button type="button" data-r11src="download">Save as HTML</button></div><pre>' + esc(html) + "</pre></div>";
  }
  function saveHtml(o) {
    var nm = "page-source.html";
    try {
      var b = new Blob([o.html || ""], { type: "text/html" }), u = URL.createObjectURL(b);
      var t = doc.createElement("a"); t.href = u; t.download = nm; t.setAttribute("data-r11tmp", "1"); t.style.display = "none"; doc.body.appendChild(t); t.click(); t.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      var a = R.dlGet ? R.dlGet() : [], host = ""; try { host = new URL(o.url || "", location.href).hostname.replace(/^www\./, ""); } catch (e) {}
      a.unshift({ name: nm, url: o.url || "", host: host, size: b.size, time: Date.now(), ok: true });
      if (R.dlSet) R.dlSet(a);
      R.toast("Saved " + nm);
    } catch (e) { R.toast("Save failed"); }
  }
  doc.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest(".r11-srcpage [data-r11src]") : null; if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    var o = {}; try { o = JSON.parse(sessionStorage.getItem("syndicate.viewSource") || "{}") || {}; } catch (e) {}
    if (b.getAttribute("data-r11src") === "copy") { if (R.copyText) R.copyText(o.html || ""); }
    else saveHtml(o);
  }, true);

  function tickSrc() {
    try {
      var b = doc.getElementById("urlbar"), u = b ? String(b.value || "").trim().replace(/\/+$/, "") : "";
      if (u !== "syndicate://source") return;
      var p = doc.querySelector("#viewport .pane.active"); if (!p) return;
      var page = p.querySelector(".page"); if (!page) return;
      if (!page.querySelector(".r11-srcpage")) { page.innerHTML = srcHtml(); page.className = "page"; }
      if (R.brand) R.brand(p, "Page source");
    } catch (e) {}
  }
  setInterval(tickSrc, 320);
  setTimeout(tickSrc, 60);
})();
