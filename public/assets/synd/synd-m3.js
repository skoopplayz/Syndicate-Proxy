/* Syndicate M3 layer loader: M3 polish CSS + behavior (plain New Tab background,
   old logo pill, Chrome menu with New window / Incognito / Tor, Games info cards,
   AI side panel shortcut, window switcher). Source lives in /assets/synd/m3*-N.txt. */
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
  load("m3c", 2).then(function (css) { if (document.getElementById("synd-m3-css")) return; var s = document.createElement("style"); s.id = "synd-m3-css"; s.textContent = css; document.head.appendChild(s); }).catch(function (e) { console.warn("synd-m3 css", e); });
  load("m3", 4).then(function (js) { (new Function(js))(); }).catch(function (e) { console.warn("synd-m3 js", e); });
})();
