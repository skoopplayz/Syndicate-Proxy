// Loader for the Syndicate Chrome layer (payload: synd-chrome.pkg + synd-chrome.css pkg).
(async function () {
  "use strict";
  async function dec(b) {
    var u = Uint8Array.from(atob(b.trim()), function (c) { return c.charCodeAt(0); });
    var s = new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(s).text();
  }
  try {
    var r = await Promise.all([fetch("/assets/css/synd-chrome.pkg").then(function (x) { return x.text(); }), fetch("/assets/js/synd-chrome.pkg").then(function (x) { return x.text(); })]);
    if (!document.getElementById("synd-chrome-css")) { var st = document.createElement("style"); st.id = "synd-chrome-css"; st.textContent = await dec(r[0]); document.head.appendChild(st); }
    (new Function(await dec(r[1])))();
  } catch (e) { console.warn("synd-chrome failed to load", e); }
})();
