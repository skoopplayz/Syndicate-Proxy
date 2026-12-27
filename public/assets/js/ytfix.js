// YouTube watch pages crashed the tab ("Aw, Snap!", STATUS_BREAKPOINT) because Chromium
// crashes on Document.startViewTransition inside a Scramjet frame. Scramjet's own workaround
// (MercuryWorkshop/scramjet issue #222) is to proxy startViewTransition in every frame and
// skip the transition. The Scramjet frame object is stored on its iframe element under the
// global "controller frame handle" symbol, so catch that assignment and add the workaround
// to the frame's init hook before the frame starts loading.
(function () {
  var sym = Symbol.for("controller frame handle");
  if (!sym) return;

  function onInit(ctx) {
    try {
      if (!ctx || !ctx.client || !ctx.client.Proxy) return;
      ctx.client.Proxy("Document.prototype.startViewTransition", {
        apply(c) {
          try {
            var vt = c.call();
            if (vt && typeof vt.skipTransition === "function") vt.skipTransition();
          } catch (e) {}
        },
      });
    } catch (e) {}
  }

  function patch(frame) {
    try {
      if (!frame || frame.__vtPatched) return;
      var hook = frame.hooks && frame.hooks.init && frame.hooks.init.post;
      var bucket = hook && hook.tap && hook.tap.callbacks;
      if (!bucket) return;
      frame.__vtPatched = true;
      var key = hook.key || "post";
      if (!bucket[key]) bucket[key] = [];
      bucket[key].push({ callback: onInit, plugin: { name: "skip-view-transitions" }, order: {} });
    } catch (e) {}
  }

  function hookIframe(el) {
    try {
      var existing = el[sym];
      if (existing) { patch(existing); return; }
      if (el.__vtHooked) return;
      el.__vtHooked = true;
      var val;
      Object.defineProperty(el, sym, {
        configurable: true,
        get: function () { return val; },
        set: function (v) {
          val = v;
          try {
            Object.defineProperty(el, sym, { value: v, writable: true, configurable: true });
          } catch (e) {}
          patch(v);
        },
      });
    } catch (e) {}
  }

  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === "IFRAME") hookIframe(node);
    if (node.querySelectorAll) {
      var list = node.querySelectorAll("iframe");
      for (var i = 0; i < list.length; i++) hookIframe(list[i]);
    }
  }

  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var added = muts[i].addedNodes;
      for (var j = 0; j < added.length; j++) scan(added[j]);
    }
  });
  mo.observe(document.documentElement || document, { childList: true, subtree: true });
  scan(document.documentElement);
})();
