/* ===== Round 6b: Games data, tiles and grid rendering (Zodiac layout, M3 UI) ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var G = window.__r6games = {
    games: [], loaded: false, loading: false, st: { src: "all", q: "", shown: 240 }, BATCH: 240,
    CONT_KEY: "syndicate.continueGames",
    I: {
      pad: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.58 16.09l-1.09-7.66C20.21 6.46 18.52 5 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" fill="currentColor"/></svg>',
      search: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" fill="currentColor"/></svg>',
      chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" fill="currentColor"/></svg>',
      check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="currentColor"/></svg>'
    }
  };
  G.SRCS = [["all", "All sources"], ["truffled", "Truffled"], ["seraph", "Seraph"], ["ckv", "CKV"], ["ugs", "UGS"]];
  G.esc = esc;
  G.read = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  G.write = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  G.pathOf = function (u) { var m = /^(?:https?:\/\/[^/]+)?(\/gm\/[^?#]+)/.exec(String(u || "")); return m ? m[1] : ""; };
  G.cont = function () { var a = G.read(G.CONT_KEY, []); return Array.isArray(a) ? a.filter(function (x) { return x && x.url; }) : []; };
  G.load = function () {
    if (G.loaded || G.loading) return;
    G.loading = true;
    fetch("/api/gmshelf").then(function (r) { return r.json(); }).then(function (d) {
      G.games = ((d && d.games) || []).map(function (g) { return { name: String(g.name || "Game"), url: g.url || "", img: g.img || "", src: String(g.src || "").toLowerCase() }; }).filter(function (g) { return g.url; });
      G.loaded = true; G.loading = false;
      var root = q("#viewport .pane.active .zgames"); if (root && root.__sxg) G.render(root);
    }).catch(function () { G.loading = false; });
  };
  G.tile = function (g, extra) {
    var ini = (g.name || "?").trim().charAt(0).toUpperCase() || "?";
    return '<button type="button" class="app-card gs-card sxg-tile' + (extra ? " " + extra : "") + '" data-url="' + esc(g.url) + '" title="' + esc(g.name) + '" aria-label="' + esc(g.name) + '">' +
      '<span class="sxg-cov"><span class="sxg-fb">' + esc(ini) + '</span>' + (g.img ? '<img loading="lazy" decoding="async" alt="" src="' + esc(g.img) + '" onerror="this.style.display=\'none\'">' : '') + '</span></button>';
  };
  G.filtered = function () {
    var out = [], st = G.st;
    for (var i = 0; i < G.games.length; i++) {
      var g = G.games[i];
      if (st.src !== "all" && g.src !== st.src) continue;
      if (st.q && g.name.toLowerCase().indexOf(st.q) < 0) continue;
      out.push(g);
    }
    out.sort(function (a, b) { return (b.img ? 1 : 0) - (a.img ? 1 : 0); });
    return out;
  };
  G.srcLabel = function () { for (var i = 0; i < G.SRCS.length; i++) if (G.SRCS[i][0] === G.st.src) return G.SRCS[i][1]; return "All sources"; };
  G.render = function (root) {
    var sx = root.__sxg; if (!sx) return;
    var st = G.st, loaded = G.loaded, games = G.games;
    var qEl = sx.querySelector(".sxg-q");
    if (qEl) {
      if (qEl.value !== st.q && document.activeElement !== qEl) qEl.value = st.q;
      qEl.placeholder = loaded ? ("Search " + games.length.toLocaleString() + " games") : "Search games";
    }
    var sb = sx.querySelector(".sxg-srcbtn"); if (sb) sb.querySelector("span").textContent = G.srcLabel();
    qa(".sxg-opt", sx).forEach(function (b) {
      var on = b.getAttribute("data-src") === st.src;
      b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false");
      var c = b.querySelector(".sxg-ck"); if (c) c.innerHTML = on ? G.I.check : "";
    });
    var cs = G.cont(), cw = sx.querySelector(".sxg-conts"), cg = sx.querySelector(".sxg-cgrid");
    if (cw && cg) {
      if (cs.length) { cw.hidden = false; cg.innerHTML = cs.slice(0, 12).map(function (g) { return G.tile(g, "sxg-ctile"); }).join(""); }
      else { cw.hidden = true; cg.innerHTML = ""; }
    }
    sx.setAttribute("data-cont", JSON.stringify(cs));
    var grid = sx.querySelector(".sxg-allgrid"), more = sx.querySelector(".sxg-more"), emp = sx.querySelector(".sxg-empty");
    if (!grid) return;
    sx.querySelector(".sxg-alllb").textContent = "All games \u00b7 " + G.srcLabel();
    if (!loaded) {
      if (more) more.hidden = true; if (emp) emp.hidden = true;
      if (!grid.getAttribute("data-loading")) { grid.setAttribute("data-loading", "1"); grid.innerHTML = Array(14).fill('<span class="sxg-skel"></span>').join(""); }
      return;
    }
    grid.removeAttribute("data-loading");
    var all = G.filtered();
    grid.innerHTML = all.slice(0, st.shown).map(function (g) { return G.tile(g); }).join("");
    if (emp) emp.hidden = all.length > 0;
    if (more) { more.hidden = all.length <= st.shown; more.textContent = "Show more games (" + Math.max(0, all.length - st.shown) + " left)"; }
  };
})();
