/* ===== Round 6c2: Syndicate Web Store — brand, views, categories, search ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var W = window.__r6ws; if (!W) return;
  var esc = W.esc, BACK = W.BACK;
  var MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-dasharray="40 14" stroke-linecap="round"></circle><circle cx="12" cy="12" r="3.1" fill="currentColor"></circle></svg>';
  var CATS = { "Shopping": "shopping", "Entertainment": "entertainment", "Tools": "tools", "Art & Design": "art" };
  var TABS = { "Discover": { q: "", head: "Featured extensions", mode: "discover" }, "Extensions": { q: "extension", head: "Extensions", mode: "listing" }, "Themes": { q: "themes", head: "Themes", mode: "listing" } };
  W.cardExt = function (card) {
    var b = card.querySelector("[data-add],[data-rm]");
    var id = b ? (b.getAttribute("data-add") || b.getAttribute("data-rm") || "") : "";
    function g(sel) { var e = card.querySelector(sel); return e ? e.textContent.trim() : ""; }
    return { id: id, name: g(".ws-name") || "Extension", author: g(".ws-author"), meta: g(".ws-meta"), desc: g(".ws-desc") };
  };
  W.removeDetail = function (cp) { var d = cp.querySelector(".r6-det"); if (d) d.remove(); };
  W.placeDet = function (cp) {
    var det = cp.querySelector(".r6-det"); if (!det) return;
    var pg = cp.closest(".page") || cp; var r = pg.getBoundingClientRect();
    det.style.position = "fixed"; det.style.top = r.top + "px"; det.style.left = r.left + "px";
    det.style.width = r.width + "px"; det.style.height = r.height + "px";
    det.style.zIndex = "20"; det.style.overflowY = "auto";
  };
  function view(cp, o) {
    cp.classList.toggle("r6-list", o.mode !== "discover");
    var sec = cp.querySelector(".ws-sec"), h = sec ? sec.querySelector("h2") : null;
    var old = cp.querySelector(".r6-crumb"); if (old) old.remove();
    if (o.mode !== "discover" && sec) {
      var c = document.createElement("div"); c.className = "r6-crumb";
      c.innerHTML = '<button type="button" class="r6-back" aria-label="Back to Web Store">' + BACK + '</button><span>Web Store</span><i>/</i><b>' + esc(o.crumb) + '</b>';
      sec.parentNode.insertBefore(c, sec);
    }
    if (h) h.textContent = o.head;
    qa(".ws-tabs button", cp).forEach(function (b) { b.classList.toggle("on", (b.textContent || "").trim() === o.tab); });
    if (o.q !== undefined) {
      var inp = cp.querySelector(".ws-search input");
      if (inp) { W.prog++; inp.value = o.q; inp.dispatchEvent(new Event("input", { bubbles: true })); W.prog--; }
    }
  }
  function brand(cp) {
    var br = cp.querySelector(".ws-brand");
    if (br && !br.querySelector(".r6-logo")) br.innerHTML = '<span class="ws-logo r6-logo">' + MARK + '</span><h1>Syndicate Web Store</h1>';
    var inp = cp.querySelector('.ws-search input[type="search"]');
    if (inp && inp.placeholder !== "Search the Syndicate Web Store") inp.placeholder = "Search the Syndicate Web Store";
    var iid = cp.querySelector(".ws-id");
    if (iid) iid.placeholder = "Paste an extension link or 32-letter extension ID";
    var hh = cp.querySelector(".ws-hero h1");
    if (hh && /Chrome Web Store/i.test(hh.textContent)) hh.textContent = "Welcome to the Syndicate Web Store";
    var hp = cp.querySelector(".ws-hero p");
    if (hp && /Chrome/i.test(hp.textContent)) hp.textContent = "Supercharge Syndicate with extensions and themes from the Chrome Web Store";
  }
  function init(cp) {
    cp.__r6 = 1;
    brand(cp);
    cp.addEventListener("click", function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      if (t.closest(".r6-det")) return;
      var card = t.closest(".ws-card");
      if (card) {
        if (t.closest("button")) return;
        ev.preventDefault(); ev.stopPropagation();
        var ext = W.cardExt(card); W.pending = ext; W.showDetail(cp, ext);
        return;
      }
      var tb = t.closest(".ws-tabs button");
      if (tb) {
        ev.preventDefault(); ev.stopPropagation();
        var name = (tb.textContent || "").trim(), cfg = TABS[name] || TABS["Extensions"];
        W.pending = null; W.removeDetail(cp);
        view(cp, { mode: cfg.mode, tab: name, crumb: name, head: cfg.head, q: cfg.q });
        return;
      }
      var cat = t.closest(".ws-cat");
      if (cat) {
        ev.preventDefault(); ev.stopPropagation();
        var cn = (cat.textContent || "").trim();
        W.pending = null; W.removeDetail(cp);
        view(cp, { mode: "listing", tab: "", crumb: cn, head: cn, q: CATS[cn] || cn.toLowerCase() });
        return;
      }
      if (t.closest(".ws-see")) {
        ev.preventDefault(); ev.stopPropagation();
        W.pending = null; W.removeDetail(cp);
        view(cp, { mode: "listing", tab: "Extensions", crumb: "Extensions", head: "Extensions", q: "extension" });
        return;
      }
      if (t.closest(".r6-back")) {
        ev.preventDefault(); ev.stopPropagation();
        W.pending = null; W.removeDetail(cp);
        view(cp, { mode: "discover", tab: "Discover", head: "Featured extensions", q: "" });
      }
    }, true);
    var inp = cp.querySelector('.ws-search input[type="search"]');
    if (inp) inp.addEventListener("input", function () {
      if (W.prog) return;
      var v = inp.value.trim();
      W.pending = null; W.removeDetail(cp);
      if (!v) { view(cp, { mode: "discover", tab: "Discover", head: "Featured extensions" }); return; }
      view(cp, { mode: "search", tab: "", crumb: "Search", head: "Results for \u201c" + v + "\u201d" });
    });
    var h = cp.querySelector(".ws-sec h2");
    if (h && /Chrome Web Store/i.test(h.textContent)) h.textContent = "Featured extensions";
    if (W.pending) W.showDetail(cp, W.pending);
  }
  function tick() {
    try {
      var cp = q(".zcp.z-ws"); if (!cp) return;
      if (!cp.__r6) init(cp);
      brand(cp);
      var h = cp.querySelector(".ws-sec h2");
      if (h && !cp.classList.contains("r6-list") && /Chrome Web Store/i.test(h.textContent)) h.textContent = "Featured extensions";
      if (W.pending && !cp.querySelector(".r6-det")) W.showDetail(cp, W.pending);
      if (cp.querySelector(".r6-det")) W.placeDet(cp);
    } catch (e) {}
  }
  setInterval(tick, 250);
  setTimeout(tick, 200);
})();
