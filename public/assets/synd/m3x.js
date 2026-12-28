/* Single boot guard: production synd-m3.js also adds this script. */
(function () {
  if (window.__m3xBoot) return; window.__m3xBoot = 1;
/* Syndicate M3 round-2 extras: suggestion dismiss, incognito dark, AI model logo. */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  var sugBlockUntil = 0, lastModelDot = "";
  document.addEventListener("keydown", function (ev) {
    var t = ev.target; if (!t || ev.key !== "Enter") return;
    if (t.id === "urlbar" || (t.closest && t.closest(".ntp-search"))) { sugBlockUntil = Date.now() + 1400; var sb = q("#cr-suggest"); if (sb) sb.remove(); }
  }, true);
  document.addEventListener("input", function (ev) {
    var t = ev.target; if (t && (t.id === "urlbar" || (t.closest && t.closest(".ntp-search")))) sugBlockUntil = 0;
  }, true);
  var MODEL_DOT = [[/claude/i, "C", "#d97757"], [/mistral/i, "M", "#f97316"], [/gemma/i, "G", "#4285f4"], [/gpt/i, "G", "#0f9d58"], [/oss/i, "O", "#202124"]];
  function tick() {
    if (sugBlockUntil) { if (Date.now() < sugBlockUntil) { var sb = q("#cr-suggest"); if (sb) sb.remove(); } else sugBlockUntil = 0; }
    var f = q("#viewport .pane.active iframe");
    if (!f) { var om = q("#omnibox"); if (om && om.classList.contains("syn-search")) om.classList.remove("syn-search"); }
    var root = document.documentElement;
    if (root.classList.contains("incognito") && root.getAttribute("data-theme") !== "dark") root.setAttribute("data-theme", "dark");
    var cs = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    if (root.style.colorScheme !== cs) root.style.colorScheme = cs;
    var mb = q(".ai-model-btn");
    if (mb) {
      var nmEl = mb.querySelector(".ai-model-name"); var nm = nmEl ? (nmEl.textContent || "") : "";
      var dot = mb.querySelector(".ai-dot");
      if (!dot) { dot = document.createElement("span"); dot.className = "ai-dot"; mb.insertBefore(dot, mb.firstChild); }
      if (lastModelDot !== nm) { lastModelDot = nm; var ch = "A", col = "#5f6368"; for (var i = 0; i < MODEL_DOT.length; i++) if (MODEL_DOT[i][0].test(nm)) { ch = MODEL_DOT[i][1]; col = MODEL_DOT[i][2]; break; } dot.textContent = ch; dot.style.background = col; }
    }
  }
  setInterval(function () { try { tick(); } catch (e) {} }, 200);
  setTimeout(tick, 120);
})();


(function(){Promise.all(["/assets/synd/m3x-r3a.js","/assets/synd/m3x-r3b.js","/assets/synd/m3x-r4a.js","/assets/synd/m3x-r4b.js","/assets/synd/m3x-r4c.js","/assets/synd/m3x-r5a.js","/assets/synd/m3x-r5b.js","/assets/synd/m3x-r5c.js","/assets/synd/m3x-r6a.js","/assets/synd/m3x-r6a2.js","/assets/synd/m3x-r6b.js","/assets/synd/m3x-r6b2.js","/assets/synd/m3x-r6c.js","/assets/synd/m3x-r6c2.js","/assets/synd/m3x-r7a.js","/assets/synd/m3x-r7b.js","/assets/synd/m3x-r7c.js","/assets/synd/m3x-r7d.js","/assets/synd/m3x-r7d2.js","/assets/synd/m3x-r7e.js","/assets/synd/m3x-r7f.js","/assets/synd/m3x-r7fix.js","/assets/synd/m3x-r7img.js","/assets/synd/m3x-r8ui.js","/assets/synd/m3x-r8games.js","/assets/synd/m3x-r8store.js","/assets/synd/m3x-r8ai-core.js","/assets/synd/m3x-r8ai.js","/assets/synd/m3x-r8ai2.js","/assets/synd/m3x-r8ai3.js","/assets/synd/m3x-r9games.js","/assets/synd/m3x-r10games.js","/assets/synd/m3x-r11games.js","/assets/synd/m3x-r10.js","/assets/synd/m3x-r11chrome.js","/assets/synd/m3x-r11keys.js","/assets/synd/m3x-r11find.js","/assets/synd/m3x-r11dl.js","/assets/synd/m3x-r11clear.js","/assets/synd/m3x-r11source.js","/assets/synd/m3x-r12.js"].map(function(u){return fetch(u).then(function(r){return r.text();});})).then(function(a){try{(new Function(a.join("\n")))();}catch(e){console.warn("m3x r3",e);}});})();

})();
