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
      var pane = paneFor(id, n);
      var tt = t.querySelector(".title"), fav = t.querySelector(".favicon");
      if (!pane) { meta[id] = { url: "", title: tt ? tt.textContent : "" }; continue; }
      var active = pane.classList.contains("active");
      var gf = pane.querySelector("iframe[data-gm]");
      var f = gf || pane.querySelector("iframe");
      var web = !!(f && !gf);
      meta[id] = { url: "", title: tt ? tt.textContent.trim() : "" };
      if (!web) {
        if (fav) mark(fav);
        if (pane.querySelector(".zgames .sxg")) meta[id].url = "syndicate://games";
        var ws = pane.querySelector(".zcp.z-ws");
        if (ws) {
          if (tt && tt.textContent.trim() !== "Syndicate Web Store") { tt.textContent = "Syndicate Web Store"; t.title = "Syndicate Web Store"; }
          if (active && document.title !== "Syndicate Web Store - Syndicate") document.title = "Syndicate Web Store - Syndicate";
          meta[id].title = "Syndicate Web Store";
        }
        continue;
      }
      var orig = decUrl(f), host = "";
      try { host = new URL(orig).hostname.replace(/^www\./, ""); } catch (e) {}
      var doc = null; try { doc = f.contentDocument; } catch (e) {}
      var title = doc && doc.title ? String(doc.title).trim() : "";
      if (title && tt && tt.textContent.trim() !== title) { tt.textContent = title; t.title = title; }
      if (active && title && document.title !== title + " - Syndicate") document.title = title + " - Syndicate";
      meta[id] = { url: orig, title: title || (tt ? tt.textContent.trim() : ""), host: host };
      if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH if (host && favH"f ië