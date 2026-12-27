/* ===== Round 3: ALWAYS-ON CHATS, EXTENSION PAGES, GAME BARS, RECENT TABS ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ---- AI page: keep the Chats side panel open on the left ------------------
  var chatPages = [];
  function keepChats() {
    qa("#viewport .ai-page").forEach(function (pg) {
      var panel = pg.querySelector("#ai-chats-panel"), btn = pg.querySelector(".ai-chats");
      if (!panel || !btn) return;
      if (panel.hidden) btn.click();
    });
  }

  // ---- Extensions: one custom page per extension ------------------------------
  function openExtPage(card) {
    var page = card.closest(".page") || q("#viewport .pane.active .page");
    if (!page || page.querySelector(".sx-page")) return;
    var nameEl = card.querySelector(".rname"), descEl = card.querySelector(".rdesc");
    var ico = card.querySelector(".ext-icon, .favicon");
    var name = nameEl ? nameEl.textContent.trim() : "Extension";
    var desc = descEl ? descEl.textContent.trim() : "";
    var icoHtml = ico ? ico.outerHTML : '<span>' + esc(name.charAt(0).toUpperCase()) + '</span>';
    var info = [];
    var pop = card.querySelector("[data-popup]");
    if (pop) {
      try {
        pop.click();
        var dlg = q(".cp-dialog");
        if (dlg) {
          qa(".ex-det", dlg).forEach(function (r) {
            var k = r.querySelector("span"), v = r.querySelector("b");
            if (k && v) info.push([k.textContent.trim(), v.textContent.trim()]);
          });
          var close = dlg.querySelector(".cp-btn.text"); if (close) close.click();
          else { var bg = q(".cp-dialog-bg"); if (bg) bg.click(); }
        }
      } catch (e) {}
    }
    var prevPos = page.style.position;
    if (getComputedStyle(page).position === "static") page.style.position = "relative";
    var wrap = document.createElement("div");
    wrap.className = "sx-page";
    wrap.innerHTML =
      '<div class="sx-top"><button class="sx-back" type="button" title="Back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/></svg></button><span class="sx-crumb">Extensions</span></div>' +
      '<div class="sx-hero"><div class="sx-ico">' + icoHtml + '</div><div><h1>' + esc(name) + '</h1><p>' + esc(desc) + '</p></div></div>' +
      '<div class="sx-actions">' +
        (card.querySelector("[data-toggle]") ? '<button class="sx-btn pri" type="button" data-sx="toggle">' + (card.querySelector("[data-toggle]").getAttribute("data-on") === "0" ? "Turn on" : "Turn off") + '</button>' : "") +
        '<button class="sx-btn" type="button" data-sx="details">Details</button>' +
        (card.querySelector("[data-remove]") ? '<button class="sx-btn rm" type="button" data-sx="remove">Remove</button>' : "") +
      '</div>' +
      '<h2 class="sx-h2">Details</h2><div class="sx-card">' +
        (info.length ? info.map(function (r) { return '<div class="sx-row"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>'; }).join("") : '<div class="sx-row"><b>Name</b><span>' + esc(name) + '</span></div><div class="sx-row"><b>Description</b><span>' + esc(desc || "No description.") + '</span></div>') +
      '</div>' +
      '<h2 class="sx-h2">Site access</h2><div class="sx-card"><div class="sx-row"><b>On all sites</b><span>This extension can read and change site data when you allow it from the toolbar menu.</span></div></div>';
    wrap.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-sx]") : null;
      if (!b) return;
      var act = b.getAttribute("data-sx");
      if (act === "details") { if (pop) pop.click(); }
      else if (act === "toggle") { var t = card.querySelector("[data-toggle]"); if (t) { t.click(); wrap.remove(); } }
      else if (act === "remove") { var r = card.querySelector("[data-remove]"); wrap.remove(); if (r) r.click(); }
    });
    wrap.querySelector(".sx-back").addEventListener("click", function () { wrap.remove(); page.style.position = prevPos; });
    page.appendChild(wrap);
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest(".sx-page") || t.closest("[data-popup]") || t.closest("[data-toggle]") || t.closest("[data-remove]") || t.closest("[data-pin]") || t.closest(".cp-btn")) return;
    var c = t.closest(".cp.z-ext .ex-card .ex-content, .cp.z-ext .ex-card .ex-iconw");
    if (!c) return;
    var card = c.closest(".ex-card"); if (!card) return;
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    openExtPage(card);
