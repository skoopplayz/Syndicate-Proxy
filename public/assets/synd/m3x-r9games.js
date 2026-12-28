/* Round 10: Syndicate Games helpers: logo, cards, header, chips, search. */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function ce(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  var LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#EA4335"/><circle cx="24" cy="24" r="11" fill="#fff"/><circle cx="24" cy="24" r="8.6" fill="#EA4335"/><path d="M24 3a21 21 0 0121 21h-9a12 12 0 00-12-12z" fill="#B3261E"/></svg>';
  var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.88a1 1 0 0 0 0-1.41Z" fill="currentColor"/></svg>';
  var SK = '<div class="sxg-skel"><span class="sk-cover"></span><span class="sk-line w70"></span><span class="sk-line w40"></span></div>';
  try {
    if (!document.getElementById("synd-r9games-css")) {
      var hd = document.head || document.documentElement;
      ["m3x-r9games.css", "m3x-r9games2.css"].forEach(function (f, i) {
        var lk = document.createElement("link"); if (!i) lk.id = "synd-r9games-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/" + f; hd.appendChild(lk);
      });
    }
  } catch (e) {}
  var G = window.__r6games; if (!G) return;
  function esc(s) { return G.esc(s); }
  function srcName(id) { for (var i = 0; i < G.SRCS.length; i++) if (G.SRCS[i][0] === id) return G.SRCS[i][1]; return ""; }
  function card(g, extra, i) {
    var b = ce("button", "app-card gs-card sxg-tile r10-gcard" + (extra ? " " + extra : ""));
    b.type = "button"; b.setAttribute("data-url", g.url || ""); b.title = g.name; b.setAttribute("aria-label", g.name);
    if (i != null) b.style.setProperty("--i", Math.min(i, 14));
    var cov = ce("span", "sxg-cov r10-thumb");
    if (g.img) {
      var img = ce("img"); img.loading = "lazy"; img.decoding = "async"; img.alt = ""; img.src = g.img;
      cov.appendChild(img);
      img.addEventListener("load", function () { if (img.naturalWidth > 0) b.classList.add("sxg-ok"); });
      img.addEventListener("error", function () { b.classList.add("sxg-noimg"); });
      if (img.complete && img.naturalWidth > 0) b.classList.add("sxg-ok");
    } else b.classList.add("sxg-noimg");
    cov.appendChild(ce("span", "sxg-fb", esc((g.name || "?").trim().charAt(0).toUpperCase() || "?")));
    b.appendChild(cov);
    var info = ce("span", "sxg-info");
    info.appendChild(ce("span", "sxg-name", esc(g.name)));
    info.appendChild(ce("span", "sxg-tag", extra === "sxg-ctile" ? "Continue playing" : (srcName(g.src) || "Play in browser")));
    b.appendChild(info);
    return b;
  }
  function clearSearch(sx, root) {
    var qEl = sx.querySelector(".sxg-q"); if (!qEl) return;
    qEl.value = "";
    if (G.st.q || G.st.src !== "all") { G.st.q = ""; G.st.src = "all"; G.st.shown = G.BATCH; G.render(root); }
    sync(sx, root); try { qEl.focus(); } catch (e) {}
  }
  function sync(sx, root) {
    if (!sx || !G) return;
    var qEl = sx.querySelector(".sxg-q"), search = sx.querySelector(".sxg-search");
    if (qEl && search) search.classList.toggle("r9-hasq", !!qEl.value);
    sx.classList.toggle("r9-query", !!(G.st && G.st.q));
    var loaded = !!G.loaded, games = G.games || [], counts = { all: games.length };
    for (var i = 0; i < games.length; i++) counts[games[i].src] = (counts[games[i].src] || 0) + 1;
    qa(".r9-chip", sx).forEach(function (b) {
      var src = b.getAttribute("data-r9-src"), on = src === G.st.src;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      var n = b.querySelector(".r9-chip-n"), val = loaded ? String(counts[src] || 0) : "";
      if (n && n.textContent !== val) n.textContent = val;
    });
  }
  function build(sx, root) {
    sx.__r9 = 2;
    var h1 = sx.querySelector(".sxg-head h1");
    if (h1 && h1.textContent !== "Syndicate Games") h1.textContent = "Syndicate Games";
    var ht = sx.querySelector(".r9-ht"); if (h1 && !ht) {
      ht = ce("div", "r9-ht"); h1.parentNode.insertBefore(ht, h1); ht.appendChild(h1);
      ht.appendChild(ce("span", "r9-sub", "Play games right in your browser"));
    } else if (ht && !sx.querySelector(".r9-sub")) {
      ht.appendChild(ce("span", "r9-sub", "Play games right in your browser"));
    }
    var ic = sx.querySelector(".sxg-ic");
    if (ic && !ic.querySelector(".r10-logo")) ic.innerHTML = '<span class="r10-logo">' + LOGO + "</span>";
    var search = sx.querySelector(".sxg-search"), qEl = sx.querySelector(".sxg-q");
    if (search && qEl) {
      search.setAttribute("role", "search");
      if (!search.querySelector(".r9-clear")) {
        var clr = ce("button", "r9-clear", X);
        clr.type = "button"; clr.setAttribute("aria-label", "Clear search"); clr.title = "Clear search";
        clr.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); clearSearch(sx, root); });
        search.appendChild(clr);
        var kb = ce("kbd", "r9-kbd", "/"); kb.setAttribute("aria-hidden", "true");
        search.appendChild(kb);
        qEl.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && qEl.value) { ev.preventDefault(); ev.stopPropagation(); clearSearch(sx, root); } });
      }
      if (qEl.placeholder !== "Search games") qEl.placeholder = "Search games";
    }
    var body = sx.querySelector(".sxg-body");
    if (body && !sx.querySelector(".r9-bar")) {
      var bar = ce("div", "r9-bar"), chips = ce("div", "r9-chips");
      chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Game sources");
      G.SRCS.forEach(function (s) {
        var b = ce("button", "r9-chip"); b.type = "button"; b.setAttribute("data-r9-src", s[0]); b.setAttribute("aria-pressed", "false");
        b.innerHTML = '<span class="r9-chip-t">' + esc(s[1]) + '</span><span class="r9-chip-n"></span>';
        b.addEventListener("click", function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (G.st.src === s[0]) return;
          G.st.src = s[0]; G.st.shown = G.BATCH; G.render(root); sync(sx, root);
        });
        chips.appendChild(b);
      });
      bar.appendChild(chips);
      var firstSec = body.querySelector(".sxg-sec"); if (firstSec) body.insertBefore(bar, firstSec); else body.appendChild(bar);
    }
    var headEl = sx.querySelector(".sxg-head"), meta = sx.querySelector(".r9-meta");
    if (!meta) { meta = ce("div", "r9-meta"); meta.setAttribute("aria-live", "polite"); }
    if (headEl && meta.parentNode !== headEl) headEl.appendChild(meta);
    var emp = sx.querySelector(".sxg-empty");
    if (emp && !emp.querySelector(".r9-clearq")) {
      emp.innerHTML = '<span class="r9-et">No games match your search.</span><button type="button" class="r9-clearq">Clear search</button>';
      emp.querySelector(".r9-clearq").addEventListener("click", function () { clearSearch(sx, root); });
    }
    if (headEl) headEl.classList.add("r9-head");
    var grid = sx.querySelector(".sxg-allgrid"); if (grid) { grid.__r10key = ""; grid.__r10n = 0; }
    sync(sx, root);
    G.render(root);
  }
  window.__r10G={G:G,LOGO:LOGO,SK:SK,q:q,qa:qa,ce:ce,esc:esc,card:card,clearSearch:clearSearch,sync:sync,build:build};
})();
