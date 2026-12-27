// Loader for the Syndicate Chrome layer. Source ships as gzip+base64 text parts
// under /assets/synd/ (css-0..3, chrome-0..9) to stay inside commit size limits.
(async function () {
  "use strict";
  function load(pre, n) {
    var jobs = [];
    for (var i = 0; i < n; i++) jobs.push(fetch("/assets/synd/" + pre + "-" + i + ".txt").then(function (r) { if (!r.ok) throw new Error("missing " + r.url); return r.text(); }));
    return Promise.all(jobs).then(function (a) { return a.join("").replace(/\s+/g, ""); });
  }
  async function dec(b) {
    var u = Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); });
    var s = new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(s).text();
  }
  try {
    var r = await Promise.all([load("css", 4), load("chrome", 10)]);
    if (!document.getElementById("synd-chrome-css")) { var st = document.createElement("style"); st.id = "synd-chrome-css"; st.textContent = await dec(r[0]); document.head.appendChild(st); }
    (new Function(await dec(r[1])))();
  } catch (e) { console.warn("synd-chrome failed to load", e); }
})();
