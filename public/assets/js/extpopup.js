// Extension popup support: keep the popup open on the click that opens it, anchor it
// to its button, fit it to the extension page instantly, and close it like Chrome does.
(function () {
  var MAX_W = 800, MAX_H = 600;
  var clickAnchor = null, openAnchor = null;
  var popupEl = null, popupFrame = null, fitTimer = 0, hadUrl = false;

  function openerOf(t) {
    return t && t.closest ? t.closest("[data-pin-popup], [data-popup]") : null;
  }

  // The browser's outside-click handler skips clicks inside [data-extpopup].
  // Mark every popup button with it so the opening click does not close the popup.
  function markOpeners() {
    var list = document.querySelectorAll("[data-pin-popup]:not([data-extpopup]), [data-popup]:not([data-extpopup])");
    for (var i = 0; i < list.length; i++) list[i].setAttribute("data-extpopup", "");
  }

  // Simulate an outside click so the browser's own popup code closes and unmounts it.
  function closeViaApp() {
    if (popupEl && document.getElementById("ext-popup")) document.body.click();
  }

  function place() {
    if (!popupEl) return;
    var m = 8, top = 88, right = 56;
    if (openAnchor && openAnchor.isConnected) {
      var r = openAnchor.getBoundingClientRect();
      top = Math.round(r.bottom + 6);
      right = Math.max(m, Math.round(window.innerWidth - r.right - 4));
    }
    popupEl.style.right = right + "px";
    popupEl.style.left = "auto";
    var left = window.innerWidth - right - popupEl.offsetWidth;
    if (left < m) { popupEl.style.left = m + "px"; popupEl.style.right = "auto"; }
    var maxTop = Math.max(m, window.innerHeight - popupEl.offsetHeight - m);
    top = Math.max(m, Math.min(top, maxTop));
    popupEl.style.top = top + "px";
  }

  function fit() {
    if (!popupEl || !popupFrame) return;
    var doc = null;
    try { doc = popupFrame.contentDocument; } catch (e) {}
    var body = doc && doc.body;
    if (body) {
      var cs = doc.defaultView ? doc.defaultView.getComputedStyle(body) : null;
      var px = function (v) { return parseFloat(v || "0") || 0; };
      var rect = body.getBoundingClientRect();
      var sw = Math.max(rect.width + px(cs && cs.marginLeft) + px(cs && cs.marginRight), body.scrollWidth + px(cs && cs.marginLeft));
      var sh = rect.height + px(cs && cs.marginTop) + px(cs && cs.marginBottom);
      if (sw >= 40 && sh >= 30) {
        var w = Math.min(MAX_W, Math.max(50, Math.ceil(sw)));
        var h = Math.min(MAX_H, Math.max(30, Math.ceil(sh)));
        if (popupEl.style.width !== w + "px" || popupEl.style.height !== h + "px") {
          popupEl.style.width = w + "px";
          popupEl.style.height = h + "px";
        }
      }
    }
    place();
  }

  function bindFrameDoc() {
    try {
      var d = popupFrame.contentDocument;
      if (d && !d.__syndEsc) {
        d.__syndEsc = true;
        d.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && popupEl) { e.preventDefault(); closeViaApp(); }
        });
        if (window.ResizeObserver) {
          try {
            var raf = 0, ro = new ResizeObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; try { fit(); } catch (e) {} }); });
            ro.observe(d.documentElement); if (d.body) ro.observe(d.body);
            d.__syndRO = ro;
          } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function onFrameLoad() {
    if (!popupFrame) return;
    var src = "";
    try { src = popupFrame.src || ""; } catch (e) {}
    if (src && src !== "about:blank" && src !== "about:srcdoc") {
      hadUrl = true;
      bindFrameDoc();
      fit();
    } else if (hadUrl) {
      // The extension closed itself (window.close) or Sapphire unmounted the frame.
      closeViaApp();
    }
  }

  function teardown() {
    if (fitTimer) { clearInterval(fitTimer); fitTimer = 0; }
    if (popupFrame) { try { popupFrame.removeEventListener("load", onFrameLoad); } catch (e) {} }
    popupEl = null; popupFrame = null; openAnchor = null; hadUrl = false;
  }

  function sync() {
    var el = document.getElementById("ext-popup");
    if (el === popupEl) { if (el) fit(); return; }
    if (popupEl) teardown();
    if (!el) return;
    popupEl = el;
    openAnchor = clickAnchor;
    popupFrame = el.querySelector("iframe");
    if (!popupFrame) return;
    hadUrl = false;
    popupFrame.addEventListener("load", onFrameLoad);
    fitTimer = setInterval(fit, 45);
    onFrameLoad();
    fit();
  }

  new MutationObserver(function () { markOpeners(); sync(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  markOpeners();

  document.addEventListener("click", function (e) {
    var op = openerOf(e.target);
    if (op) clickAnchor = op;
  }, true);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && popupEl) { e.preventDefault(); closeViaApp(); }
  }, true);

  // A second click on the pinned button of the open popup closes it.
  var pinned = document.getElementById("pinned-exts");
  if (pinned) {
    pinned.addEventListener("click", function (e) {
      var b = openerOf(e.target);
      if (!b || !b.hasAttribute("data-pin-popup")) return;
      if (popupEl && openAnchor && openAnchor.getAttribute("data-pin-popup") === b.getAttribute("data-pin-popup")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeViaApp();
      }
    }, true);
  }
  setInterval(sync, 250);
})();
