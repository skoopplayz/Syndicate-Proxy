/* ===== Round 7b: Theme gallery UI in Customize Syndicate + Settings ===== */
(function () {
  "use strict";
  function ready() { return window.__r7th; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function curId() { return ready().get("syndicate.themePreset", "classic"); }
  function swatches(cur) {
    return ready().THEMES.map(function (T) {
      return '<button type="button" class="r7-th' + (cur === T[0] ? " on" : "") + '" data-r7th="' + T[0] + '" title="' + esc(T[1]) + '" aria-label="' + esc(T[1]) + '"><i style="--a:' + T[2] + ';--b:' + T[3] + '"></i></button>';
    }).join("");
  }
  function gallery(cur) {
    return ready().THEMES.map(function (T) {
      return '<button type="button" class="r7-tcard' + (cur === T[0] ? " on" : "") + '" data-r7th="' + T[0] + '"><span class="r7-pv" style="--a:' + T[2] + ';--b:' + T[3] + '"><i></i><b></b><u></u></span><span class="r7-tn">' + esc(T[1]) + '</span></button>';
    }).join("");
  }
  function fillSide() {
    var R = ready(); if (!R) return;
    var side = document.querySelector(".ntp-side"); if (!side) return;
    var cur = curId(), dark = R.mode() === "dark";
    var acc = R.get("syndicate.accent", "") || (dark ? R.theme(cur)[3] : R.theme(cur)[2]);
    var card = side.querySelector(".sp-card"); if (!card) return;
    if (!card.querySelector(".r7-side-themes")) {
      var box = document.createElement("div"); box.className = "r7-side-themes";
      box.innerHTML = '<div class="r7-lbl">Chrome themes</div><div class="r7-swatches">' + swatches(cur) + '</div>';
      var hr = card.querySelector(".sp-hr");
      if (hr) hr.parentNode.insertBefore(box, hr); else card.appendChild(box);
      var cols = card.querySelector(".sp-colors");
      if (cols) cols.innerHTML = R.ACC.map(function (c) { return '<button type="button" class="sp-color" data-acc="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '"><span style="--c:' + c[0] + '"></span></button>'; }).join("");
    }
    var ts = side.querySelectorAll(".r7-th");
    for (var i = 0; i < ts.length; i++) ts[i].classList.toggle("on", ts[i].getAttribute("data-r7th") === cur);
    var tn = card.querySelector(".sp-snap-t"); if (tn) tn.textContent = R.theme(cur)[1];
    var cs = side.querySelectorAll(".sp-color");
    for (var j = 0; j < cs.length; j++) cs[j].classList.toggle("on", cs[j].getAttribute("data-acc") === acc);
    var pv = card.querySelector(".sp-snap");
    if (pv) pv.style.setProperty("--sp-a", acc);
  }
  function fillSettings() {
    var R = ready(); if (!R) return;
    var cps = [].slice.call(document.querySelectorAll("#viewport .pane.active .cp")), cp = null;
    for (var i = 0; i < cps.length; i++) if (cps[i].querySelector(".theme-grid")) cp = cps[i];
    if (!cp) return;
    var cur = curId(), gal = cp.querySelector(".r7-gal");
    if (!gal) {
      var card = cp.querySelector(".theme-grid").closest(".card"); if (!card) return;
      var wrap = document.createElement("div"); wrap.className = "r7-set-themes";
      wrap.innerHTML = '<div class="r7-gal-h">Theme colors</div><div class="r7-gal">' + gallery(cur) + '</div><div class="r7-gal-note">Pick a Chrome-style theme. Light and dark mode each use their own tuned palette.</div>';
      card.parentNode.insertBefore(wrap, card.nextSibling);
    } else {
      var cards = gal.querySelectorAll(".r7-tcard");
      for (var k = 0; k < cards.length; k++) cards[k].classList.toggle("on", cards[k].getAttribute("data-r7th") === cur);
    }
  }
  function refresh() { try { fillSide(); fillSettings(); } catch (e) {} }
  document.addEventListener("click", function (ev) {
    var R = ready(); if (!R) return;
    var t = ev.target; if (!t || !t.closest) return;
    var th = t.closest("[data-r7th]");
    if (th) {
      ev.preventDefault();
      R.set("syndicate.themePreset", th.getAttribute("data-r7th"));
      R.apply(); refresh();
      return;
    }
    var ac = t.closest(".sp-color[data-acc]");
    if (ac) {
      R.set("syndicate.accent", ac.getAttribute("data-acc"));
      R.apply(); refresh();
    }
  }, true);
  setInterval(refresh, 260);
  setTimeout(refresh, 120);
})();
