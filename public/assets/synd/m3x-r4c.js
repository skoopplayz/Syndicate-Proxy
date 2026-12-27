/* ===== Round 4c: Customize Syndicate sidebar on the New Tab page, small polish ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 13.4l-4.9 4.9a1 1 0 0 1-1.4-1.4L10.6 12 5.7 7.1a1 1 0 0 1 1.4-1.4L12 10.6l4.9-4.9a1 1 0 0 1 1.4 1.4L13.4 12l4.9 4.9a1 1 0 0 1-1.4 1.4z"/></svg>';
  var PENCIL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';
  var ACC = [["#0b57d0", "Default color"], ["#146c2e", "Green"], ["#7c4dff", "Purple"], ["#b3261e", "Red"], ["#007b83", "Teal"]];
  function getSet() { try { return JSON.parse(localStorage.getItem("syndicate.settings") || "{}") || {}; } catch (e) { return {}; } }
  function saveSet(s) { try { localStorage.setItem("syndicate.settings", JSON.stringify(s)); } catch (e) {} }
  function applyTheme(t) {
    var s = getSet(); s.theme = t; saveSet(s);
    var real = t === "device" ? (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
    document.documentElement.setAttribute("data-theme", real);
    document.documentElement.style.colorScheme = real;
  }
  function applyAccent(c) {
    if (c && c !== "#0b57d0") document.documentElement.style.setProperty("--cr-primary", c);
    else document.documentElement.style.removeProperty("--cr-primary");
  }
  function nav(u) {
    var bar = document.getElementById("urlbar"); if (!bar) return;
    bar.value = u; bar.dispatchEvent(new Event("input", { bubbles: true }));
    bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }
  function row(label, key) {
    return '<label class="sp-row"><span>' + label + '</span><input type="checkbox" class="sp-sw" data-k="' + key + '"' + (localStorage.getItem("syndicate." + key) === "1" ? "" : " checked") + '><i></i></label>';
  }
  function toggles() {
    var sh = localStorage.getItem("syndicate.ntpHideShortcuts") === "1", ft = localStorage.getItem("syndicate.ntpHideFoot") === "1";
    qa(".ntp .ntp-shortcuts").forEach(function (e) { e.style.display = sh ? "none" : ""; });
    qa(".ntp .ntp-foot").forEach(function (e) { e.style.display = ft ? "none" : ""; });
  }
  function buildSide(ntp) {
    if (q(".ntp-side")) return;
    var cur = getSet().theme || "light";
    var side = document.createElement("aside"); side.className = "ntp-side";
    side.innerHTML = '<div class="ntp-side-head"><span>Customize Syndicate</span><button type="button" class="ntp-side-x" title="Close" aria-label="Close">' + X + '</button></div>' +
      '<div class="ntp-side-scroll">' +
      '<section class="sp-card"><h2>Appearance</h2>' +
      '<div class="sp-snap"><div class="sp-snap-bg"><div class="sp-snap-win"><i class="b1"></i><i class="b2"></i></div></div><div class="sp-snap-t">Default Syndicate</div></div>' +
      '<button type="button" class="sp-btn sp-theme-btn"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1-.24-.27-.39-.62-.39-1 0-.83.67-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.42-4.03-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>Change theme</button><hr class="sp-hr">' +
      '<div class="cz-seg">' + [["light", "Light"], ["dark", "Dark"], ["device", "Device"]].map(function (t) { return '<button type="button" data-th="' + t[0] + '"' + (cur === t[0] ? ' class="on"' : "") + '>' + t[1] + '</button>'; }).join("") + '</div>' +
      '<div class="sp-colors" role="radiogroup" aria-label="Colors">' + ACC.map(function (a) { return '<button type="button" class="sp-color" data-acc="' + a[0] + '" title="' + a[1] + '" aria-label="' + a[1] + '"><span style="--c:' + a[0] + '"></span></button>'; }).join("") + '</div>' +
      '</section>' +
      '<section class="sp-card"><h2>Toolbar</h2><div class="sp-note">Show or hide the tools on the New Tab page.</div></section>' +
      '<section class="sp-card"><h2>Shortcuts</h2>' + row("Show shortcuts", "ntpHideShortcuts") + '</section>' +
      '<section class="sp-card"><h2>Cards</h2>' + row("Show footer", "ntpHideFoot") + '</section>' +
      '</div>';
    document.body.appendChild(side);
    var tb = document.getElementById("toolbar") || document.getElementById("tabs");
    var top = tb ? Math.max(0, tb.getBoundingClientRect().bottom) : 0;
    side.style.top = top + "px";
    side.style.height = (window.innerHeight - top) + "px";
    var accent = localStorage.getItem("syndicate.accent") || "#0b57d0";
    qa(".sp-color", side).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-acc") === accent); });
    q(".ntp-side-x", side).addEventListener("click", function () { side.remove(); });
    q(".sp-theme-btn", side).addEventListener("click", function () { nav("syndicate://settings"); });
    qa("[data-th]", side).forEach(function (b) {
      b.addEventListener("click", function () {
        applyTheme(b.getAttribute("data-th"));
        qa("[data-th]", side).forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
    qa(".sp-color", side).forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.getAttribute("data-acc");
        try { localStorage.setItem("syndicate.accent", c); } catch (e) {}
        applyAccent(c);
        qa(".sp-color", side).forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
    qa(".sp-sw", side).forEach(function (sw) {
      sw.addEventListener("change", function () {
        try { localStorage.setItem("syndicate." + sw.getAttribute("data-k"), sw.checked ? "0" : "1"); } catch (e) {}
        toggles();
      });
    });
  }
  function tinfoilFix() {
    qa(".ai-model-item").forEach(function (it) {
      var im = it.querySelector(".ai-log");
      if (im && /tinfoil/i.test(it.textContent || "") && /openai\.com/.test(im.src)) im.src = "/api/favicon?u=" + encodeURIComponent("tinfoil.sh");
    });
  }
  function tick() {
    try { tinfoilFix(); } catch (e) {}
    var ntp = q(".ntp");
    if (!ntp) { var old = q(".ntp-side"); if (old) old.remove(); qa(".ntp-edit").forEach(function (x) { x.remove(); }); return; }
    if (!q(".ntp-edit")) {
      var b = document.createElement("button"); b.type = "button"; b.className = "ntp-edit"; b.title = "Customize Syndicate"; b.setAttribute("aria-label", "Customize Syndicate");
      b.innerHTML = PENCIL + "<span>Customize</span>";
      b.addEventListener("click", function () { if (q(".ntp-side")) q(".ntp-side").remove(); else buildSide(ntp); });
      document.body.appendChild(b);
    }
    toggles();
  }
  setInterval(function () { try { tick(); } catch (e) {} }, 450);
  setTimeout(tick, 300);
})();
