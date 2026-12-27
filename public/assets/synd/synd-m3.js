/* Syndicate M3 layer loader: M3 polish CSS + behavior (plain New Tab background,
   old logo pill, Chrome menu with New window / Incognito / Tor, Games info cards,
   AI side panel shortcut, window switcher). Source lives in /assets/synd/m3*-N.txt. */
(function () {
  "use strict";
  function load(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.text(); }).then(function (t) {
      var bin = atob(t.replace(/\s+/g, "")); var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    });
  }
  Promise.all([0, 1].map(function (i) { return load("/assets/synd/m3c-" + i + ".txt"); })).then(function (parts) {
    var s = document.createElement("style"); s.id = "synd-m3-css"; s.textContent = parts.join(""); document.head.appendChild(s);
  }).catch(function (e) { console.warn("synd-m3 css", e); });
  Promise.all([0, 1, 2, 3].map(function (i) { return load("/assets/synd/m3-" + i + ".txt"); })).then(function (parts) {
    new Function(parts.join(""))();
  }).catch(function (e) { console.warn("synd-m3 js", e); });
})();
