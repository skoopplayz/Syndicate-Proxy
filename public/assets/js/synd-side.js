// Loader for the Syndicate AI side panel (payload: synd-side.pkg).
(async function () {
  "use strict";
  async function dec(b) {
    var u = Uint8Array.from(atob(b.trim()), function (c) { return c.charCodeAt(0); });
    var s = new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(s).text();
  }
  try { (new Function(await dec(await fetch("/assets/js/synd-side.pkg").then(function (x) { return x.text(); }))))(); }
  catch (e) { console.warn("synd-side failed to load", e); }
})();
