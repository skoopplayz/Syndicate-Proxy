// Loader for the Syndicate AI side panel (gzip+base64 text parts: side-0..2).
(async function () {
  "use strict";
  try {
    var jobs = [];
    for (var i = 0; i < 3; i++) jobs.push(fetch("/assets/synd/side-" + i + ".txt").then(function (r) { if (!r.ok) throw new Error("missing side part"); return r.text(); }));
    var b64 = (await Promise.all(jobs)).join("").replace(/\s+/g, "");
    var u = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); });
    var s = new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"));
    (new Function(await new Response(s).text()))();
  } catch (e) { console.warn("synd-side failed to load", e); }
})();
