// GM Shelf games: play the game files served by /gm/ directly in the tab.
// The Scramjet proxy cannot load pages from its own origin, so each game runs
// in a same-origin iframe. The tab address is syndicate://gmshelf?u=<game link>,
// which keeps Back, Forward and Reload working.
(function () {
  "use strict";
  var names = Object.create(null); // "/gm/<repo>/<path>" -> game name
  var asked = false;
  var GM_RE = /^syndicate:\/\/gmshelf\?(?:.*&)?u=([^&]+)/i;
  var pending = null; // game link from a card click, used until the bar shows it
  var pendingAt = 0;

  function bar() { return document.getElementById("urlbar"); }
  function activePane() { return document.querySelector("#viewport .pane.active"); }
  function gmPath(v) {
    var m = /^(?:https?:\/\/[^/]+)?(\/gm\/[^?#]+)/.exec(String(v || ""));
    return m ? m[1] : "";
  }
  function decodeInternal(v) {
    var m = GM_RE.exec(String(v || "").trim());
    if (!m) return "";
    try { return decodeURIComponent(m[1]); } catch (e) { return ""; }
  }
  function internalUrl(abs) { return "syndicate://gmshelf?u=" + encodeURIComponent(abs); }
  // Accepts a /gm/ link (relative or absolute) or an internal game address.
  function gameLink(v) {
    v = String(v || "").trim();
    var d = decodeInternal(v);
    if (d) v = d;
    var p = gmPath(v);
    if (!p) return null;
    return { path: p, abs: /^https?:\/\//i.test(v) ? v.split("#")[0] : location.origin + v.split("#")[0] };
  }
  function catalog() {
    if (asked) return;
    asked = true;
    fetch("/api/gmshelf").then(function (r) { return r.json(); }).then(function (d) {
      ((d && d.games) || []).forEach(function (g) {
        var p = gmPath(g && g.url);
        if (p && g.name) names[p] = String(g.name);
      });
    }).catch(function () { asked = false; });
  }
  function slugName(p) {
    var parts = String(p || "").split("/").filter(Boolean);
    var seg = parts.pop() || "";
    if (/^index(\.html?)?$/i.test(seg)) seg = parts.pop() || "";
    try { seg = decodeURIComponent(seg); } catch (e) {}
    seg = seg.replace(/\.html?$/i, "").replace(/[-_]+/g, " ").trim();
    return seg ? seg.charAt(0).toUpperCase() + seg.slice(1) : "Game";
  }
  function nameOf(p) { return names[p] || slugName(p); }

  function currentGame() {
    var b = bar();
    if (!b) return null;
    var val = (b.value || "").trim();
    var v = decodeInternal(val);
    if (!v) {
      // A real address or another internal page in the bar means this is not a game view.
      // While the bar is focused it shows the game link, so no action is needed either.
      if (/^(syndicate|https?|about|chrome):/i.test(val)) return null;
      v = b.getAttribute("data-game-url") || "";
    }
    var g = gameLink(v);
    if (g) { pending = null; return g; }
    if (pending && Date.now() - pendingAt < 1500) { var pg = gameLink(pending); pending = null; return pg; }
    pending = null;
    return null;
  }

  function tick() {
    var pane = activePane();
    if (!pane) return;
    // Panes that no longer hold a game iframe lose their game marker.
    document.querySelectorAll("#viewport .pane[data-gm]").forEach(function (p) {
      if (!p.querySelector("iframe[data-gm]")) p.removeAttribute("data-gm");
    });
    var g = currentGame();
    if (g) {
      catalog();
      var f = pane.querySelector("iframe[data-gm]");
      if (!f || f.getAttribute("data-gm") !== g.abs) {
        pane.innerHTML = "";
        f = document.createElement("iframe");
        f.setAttribute("data-gm", g.abs);
        f.setAttribute("allow", "fullscreen; autoplay; gamepad; clipboard-read; clipboard-write");
        f.setAttribute("allowfullscreen", "true");
        f.setAttribute("title", nameOf(g.path));
        f.src = g.abs;
        pane.appendChild(f);
      }
      if (pane.getAttribute("data-gm") !== g.path) pane.setAttribute("data-gm", g.path);
    }
    // Game tabs show the game name in the tab strip and the window title.
    document.querySelectorAll("#viewport .pane[data-gm]").forEach(function (p) {
      var id = p.getAttribute("data-tab");
      if (!id) return;
      var tabEl = document.querySelector('.tab[data-id="' + id + '"]');
      if (!tabEl) return;
      var nm = nameOf(p.getAttribute("data-gm"));
      var ttl = tabEl.querySelector(".title");
      if (ttl && ttl.textContent !== nm) ttl.textContent = nm;
      if (tabEl.title !== nm) tabEl.title = nm;
      if (p.classList.contains("active") && document.title !== nm + " - Syndicate") document.title = nm + " - Syndicate";
    });
  }

  // Open a GM Shelf card as an internal game tab (adds a history entry, so Back works).
  document.addEventListener("click", function (e) {
    var c = e.target && e.target.closest ? e.target.closest(".gs-card[data-url]") : null;
    if (!c) return;
    var g = gameLink(c.getAttribute("data-url"));
    if (!g) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    catalog();
    pending = g.abs; pendingAt = Date.now();
    var b = bar();
    if (!b) return;
    b.value = internalUrl(g.abs);
    b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    tick();
  }, true);

  try {
    new MutationObserver(function () { tick(); }).observe(document.getElementById("tabs") || document.body, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(tick, 120);
  tick();
})();
