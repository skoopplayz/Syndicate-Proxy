// Syndicate: block page zoom (mobile and desktop) and hide the Wisp URL in Settings.
(function () {
  var root = document.head || document.documentElement;
  if (root && !document.getElementById("syndicate-nozoom-style")) {
    try {
      var st = document.createElement("style");
      st.id = "syndicate-nozoom-style";
      st.textContent = "html,body{touch-action:pan-x pan-y;-ms-content-zooming:none;text-size-adjust:100%;-webkit-text-size-adjust:100%}#menu .zoom-row,.zoom-row{display:none!important}";
      root.appendChild(st);
    } catch (e) {}
  }
  // Desktop: block Ctrl/Cmd + plus, minus and 0, and Ctrl + mouse wheel.
  document.addEventListener("keydown", function (e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    var k = e.key;
    if (k === "+" || k === "-" || k === "=" || k === "_" || k === "0" || e.code === "NumpadAdd" || e.code === "NumpadSubtract") e.preventDefault();
  }, true);
  document.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, { passive: false, capture: true });
  // Mobile: block pinch zoom and double-tap zoom (some mobile browsers ignore the viewport meta).
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (n) {
    document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false, capture: true });
  });
  document.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false, capture: true });
  document.addEventListener("touchmove", function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false, capture: true });
  document.addEventListener("dblclick", function (e) { e.preventDefault(); }, { passive: false, capture: true });
  // Settings: hide the Wisp URL from the "Proxy engine" description.
  function hideWisp() {
    var rows = document.querySelectorAll("#viewport .pane.active .row");
    for (var i = 0; i < rows.length; i++) {
      var n = rows[i].querySelector(".rname");
      var d = rows[i].querySelector(".rdesc");
      if (!n || !d || (n.textContent || "").trim() !== "Proxy engine") continue;
      var t = d.textContent || "";
      if (t.indexOf("Wisp") < 0) continue;
      d.textContent = t.replace(/\s*·?\s*Wisp\s+\S+/g, "").replace(/\s{2,}/g, " ").trim();
    }
  }
  hideWisp();
  setInterval(hideWisp, 400);
})();
