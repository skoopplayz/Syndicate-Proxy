/* ===== Round 7: make page images load reliably inside Scramjet frames ===== */
(function () {
  "use strict";
  try {
    if (!document.getElementById("synd-r7fix2-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r7fix2-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r7fix2.css";
      document.head.appendChild(lk);
    }
  } catch (e) {}
  function patchDoc(d) {
    if (!d || d.__r7img) return;
    d.__r7img = 1;
    try {
      d.addEventListener("error", function (ev) {
        var img = ev.target;
        if (!img || img.tagName !== "IMG" || img.__r7retry) return;
        var src = img.currentSrc || img.src || "";
        if (!src || /^data:/i.test(src)) return;
        img.__r7retry = 1;
        try { img.src = src; } catch (e) {}
      }, true);
    } catch (e) {}
  }
  function forceImages(d) {
    if (!d || !d.images) return;
    var imgs = d.images, n = imgs.length;
    if (n > 400) n = 400;
    for (var i = 0; i < n; i++) {
      var img = imgs[i];
      if (!img || img.__r7eager) continue;
      if (img.loading === "lazy" && !img.complete) {
        img.__r7eager = 1;
        img.loading = "eager";
      }
      if (img.complete && img.naturalWidth === 0 && !img.__r7retry) {
        var src = img.currentSrc || img.src || "";
        if (src && !/^data:/i.test(src)) { img.__r7retry = 1; try { img.src = src; } catch (e) {} }
      }
    }
  }
  function tick() {
    try {
      var frs = document.querySelectorAll("#viewport iframe");
      for (var i = 0; i < frs.length; i++) {
        var d = null;
        try { d = frs[i].contentDocument; } catch (e) {}
        if (!d) continue;
        patchDoc(d);
        forceImages(d);
      }
    } catch (e) {}
  }
  setInterval(tick, 400);
  setTimeout(tick, 600);
})();
