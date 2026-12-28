/* ===== Round 6a2: live tab titles and favicons from the site being viewed ===== */
(function () {
  "use strict";
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-dasharray="40 14" stroke-linecap="round"></circle><circle cx="12" cy="12" r="3.1" fill="currentColor"></circle></svg>';
  function decUrl(f) {
    function tryDec(x) {
      if (!x) return "";
      if (/^https?:\/\//i.test(x) && x.indexOf("/~/") < 0) return x;
      var last = (x.split(/[?#]/)[0].split("/").pop() || "");
      try {
        var b = last.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
        var d = decodeURIComponent(escape(atob(b)));
        if (/^https?:\/\//i.test(d)) return d;
      } catch (e) {}
      return "";
    }
    var s = ""; try { s = f.contentWindow.location.href || ""; } catch (e) {}
    return tryDec(s) || tryDec(f.getAttribute("src") || "");
  }
  function setFav(fav, host) {
    var img = fav.querySelector("img.r6-fav");
    if (!img || img.getAttribute("data-h") !== host) {
      fav.innerHTML = '<img class="r6-fav" data-h="' + host.replace(/"/g, "") + '" alt="" src="/api/favicon?u=' + encodeURIComponent(host) + '"><span class="r6-fb">' + host.charAt(0).toUpperCase() + '</span>';
      img = fav.querySelector("img.r6-fav");
      fav.classList.remove("r6-fb-on");
      img.addEventListener("error", function () { img.setAttribute("data-bad", "1"); fav.classList.add("r6-fb-on"); });
      img.addEventListener("load", function () { img.removeAttribute("data-bad"); fav.classList.remove("r6-fb-on"); });
    }
    if (img.getAttribute("data-bad")) fav.classList.add("r6-fb-on");
    else if (img.complete && img.naturalWidth > 0) fav.classList.remove("r6-fb-on");
  }
  function mark(fav) { if (fav && !fav.querySelector("img.syn-tab-logo")) { fav.innerHTML = '<img class="syn-tab-logo" src="/assets/icons/syndicate.svg" alt="" aria-hidden="true">'; fav.setAttribute("data-syn-gray", "1"); fav.classList.remove("r6-fb-on"); } }
  function tickTabs() {
    var tabs = qa("#tabs .tab"), panes = qa("#viewport .pane");
    var meta = {};
    function paneFor(id, ix) {
      for (var i = 0; i < panes.length; i++) if (panes[i].getAttribute("data-tab") === id) return panes[i];
      return panes[ix] || null;
    }
    for (var n = 0; n < tabs.length; n++) {
      var t = tabs[n], id = t.getAttribute("data-id");
      var pane = paneFor(id, n), frame = pane ? pane.querySelector("iframe") : null;
      var title = "", orig = "", host = "";
      var titleEl = pane ? pane.querySelector(".ntp-title, .r10-logo, .cp h1, .ai-page h1") : null;
      if (frame) {
        orig = decUrl(frame);
        try { title = frame.contentDocument && frame.contentDocument.title || ""; } catch (e) {}
        if (!title) { try { var tt0 = frame.contentDocument && frame.contentDocument.querySelector("title"); if (tt0) title = tt0.textContent || ""; } catch (e) {} }
        if (!title && orig) { try { title = new URL(orig).hostname.replace(/^www\./i, ""); } catch (e) {} }
        try { host = new URL(orig).hostname; } catch (e) {}
      } else {
        orig = pane ? (pane.getAttribute("data-url") || "") : "";
        if (!orig && pane) {
          var m2 = /syndicate:\/\/([a-z0-9-]+)/i.exec(pane.innerHTML.slice(0, 1200));
          if (m2) orig = "syndicate://" + m2[1];
          else if (pane.querySelector(".ntp")) orig = "syndicate://newtab";
          else if (pane.querySelector(".st-wrap")) orig = "syndicate://settings";
          else if (pane.querySelector(".cp, .ai-page, [data-url=\"syndicate://ai\"]")) orig = "syndicate://ai";
          else if (pane.querySelector(".r11-dlpage")) orig = "syndicate://downloads";
          else if (pane.querySelector(".r11-srcpage")) orig = "syndicate://view-source";
        }
        title = titleEl ? (titleEl.textContent || "").trim() : "";
        if (!title) { if (/settings/i.test(orig)) title = "Settings"; else if (/newtab/i.test(orig)) title = "New Tab"; else if (/downloads/i.test(orig)) title = "Downloads"; else if (/\/ai/i.test(orig)) title = "Syndicate AI"; else if (/games/i.test(orig)) title = "Games"; else if (/cloud/i.test(orig)) title = "Cloud"; else if (/apps/i.test(orig)) title = "Apps"; else if (/history/i.test(orig)) title = "History"; else if (//source/i.test(orig)) title = "View Source"; }
        if (/newtab/i.test(orig)) orig = "syndicate://newtab";
      }
      var tt = t.querySelector(".title, .tab-title"), fav = t.querySelector(".favicon");
      if (tt && title && tt.textContent !== title) tt.textContent = title;
      if (t.title !== title) t.title = title;
      if (pane) { var active = t.classList.contains("active"); if (active && title && document.title !== title + " - Syndicate") document.title = title + " - Syndicate"; }
      meta[id] = { url: orig, title: title || (tt ? tt.textContent.trim() : ""), host: host };
      if (host && fav) setFav(fav, host);
    }
    window.__synTabMeta = meta;
  }
  setInterval(function () { try { tickTabs(); } catch (e) {} }, 240);
  setTimeout(function () { try { tickTabs(); } catch (e) {} }, 150);
})();
