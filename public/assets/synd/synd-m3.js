/* Syndicate M3 layer loader: M3 polish CSS + behavior (plain New Tab, old red
   logo, compact Chrome menu, query in the address bar, Games/Apps cards, full-width pages). Source lives in /assets/synd/m3*-N.txt. */
(function () {
  "use strict";
  function dec(b64) {
    var u = Uint8Array.from(atob(b64.replace(/\s+/g, "")), function (c) { return c.charCodeAt(0); });
    var s = new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(s).text();
  }
  function load(pre, n) {
    var jobs = []; for (var i = 0; i < n; i++) jobs.push(fetch("/assets/synd/" + pre + "-" + i + ".txt", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("missing " + pre + " part"); return r.text(); }));
    return Promise.all(jobs).then(function (a) { return dec(a.join("")); });
  }
  window.addEventListener("click", function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    if (t.closest('.ntp [data-url="syndicate://ai"]')) {
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      var b = document.getElementById("urlbar"); if (b) { b.value = "syndicate://ai"; b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }
    }
  }, true);
  // Tor is removed: clear any old Tor state.
  try { localStorage.removeItem("syndicate.tor"); document.documentElement.classList.remove("tor-on"); } catch (e) {}
  // New Tab shortcuts: only Games, Cloud, AI, Apps by default.
  try {
    if (localStorage.getItem("syndicate.ntpFix3") !== "1") {
      localStorage.setItem("syndicate.ntpShortcuts", JSON.stringify([
        { label: "Games", url: "syndicate://games", icon: "games" },
        { label: "Cloud", url: "syndicate://cloud", icon: "cloud" },
        { label: "AI", url: "syndicate://ai", icon: "spark" },
        { label: "Apps", url: "syndicate://apps", icon: "apps" }
      ]));
      localStorage.setItem("syndicate.ntpFix3", "1");
    }
  } catch (e) {}
  // Settings > Edit shortcuts uses the shortcut editor from the New Tab layer.
  document.addEventListener("synd:edit-shortcuts", function () {
    var b = document.createElement("button"); b.setAttribute("data-shortcut-edit", "1"); b.style.display = "none";
    document.body.appendChild(b); b.click(); b.remove();
  });
  load("m3c", 6).then(function (css) { if (document.getElementById("synd-m3-css")) return; var s = document.createElement("style"); s.id = "synd-m3-css"; s.textContent = css; document.head.appendChild(s); }).catch(function (e) { console.warn("synd-m3 css", e); });
  load("m3", 6).then(function (js) { (new Function(js))(); }).catch(function (e) { console.warn("synd-m3 js", e); });
})();
/* m3x-loader */ (function(){var s=document.createElement("link");s.rel="stylesheet";s.href="/assets/synd/m3x.css";document.head.appendChild(s);var j=document.createElement("script");j.src="/assets/synd/m3x.js";document.head.appendChild(j);})();
