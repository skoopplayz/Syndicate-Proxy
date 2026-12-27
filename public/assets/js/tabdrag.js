// Smooth tab dragging. Drag a tab left or right: it follows the pointer, the
// other tabs slide out of the way, and the new order is kept when the app
// rebuilds the tab strip.
(function () {
  var tabsEl = document.getElementById("tabs");
  if (!tabsEl) return;
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var order = null;

  function tabEls() {
    return [].slice.call(tabsEl.children).filter(function (el) {
      return el.classList && el.classList.contains("tab") && el.hasAttribute("data-id");
    });
  }

  function applyOrder() {
    var els = tabEls();
    if (!els.length) return;
    var ids = els.map(function (el) { return el.getAttribute("data-id"); });
    order = order.filter(function (id) { return ids.indexOf(id) >= 0; });
    ids.forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); });
    var sorted = els.slice().sort(function (a, b) {
      return order.indexOf(a.getAttribute("data-id")) - order.indexOf(b.getAttribute("data-id"));
    });
    for (var i = 0; i < sorted.length; i++) {
      if (tabsEl.children[i] !== sorted[i]) tabsEl.insertBefore(sorted[i], tabsEl.children[i] || null);
    }
  }

  // The app sets tabsEl.innerHTML on every tab render. Re-apply the user's
  // order right after each render.
  var desc = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
  if (desc && desc.set && desc.get) {
    try {
      Object.defineProperty(tabsEl, "innerHTML", {
        configurable: true,
        get: function () { return desc.get.call(tabsEl); },
        set: function (v) {
          desc.set.call(tabsEl, v);
          if (order) { try { applyOrder(); } catch (e) {} }
        },
      });
    } catch (e) {}
  }

  function place(el, pointerX, grab) {
    var base = tabsEl.getBoundingClientRect().left + el.offsetLeft;
    var dx = (pointerX - grab) - base;
    el.style.transform = "translateX(" + dx + "px)";
  }

  function flip(el, mutate) {
    if (reduce) { mutate(); return; }
    var before = el.getBoundingClientRect().left;
    mutate();
    var after = el.getBoundingClientRect().left;
    var delta = before - after;
    if (!delta) return;
    el.style.transition = "none";
    el.style.transform = "translateX(" + delta + "px)";
    void el.offsetWidth;
    el.style.transition = "transform 0.18s cubic-bezier(0.2, 0, 0, 1)";
    el.style.transform = "";
    setTimeout(function () { el.style.transition = ""; el.style.transform = ""; }, 200);
  }

  var drag = null;
  var suppressClick = 0;

  tabsEl.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest && e.target.closest(".tclose")) return;
    var el = e.target.closest ? e.target.closest(".tab[data-id]") : null;
    if (!el) return;
    var r = el.getBoundingClientRect();
    drag = { el: el, pid: e.pointerId, grab: e.clientX - r.left, startX: e.clientX, active: false };
  });

  window.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.active) {
      if (Math.abs(e.clientX - drag.startX) < 6) return;
      drag.active = true;
      order = tabEls().map(function (t) { return t.getAttribute("data-id"); });
      drag.el.classList.add("cr-dragging");
      try { tabsEl.setPointerCapture(e.pointerId); } catch (err) {}
    }
    if (e.cancelable) e.preventDefault();
    var el = drag.el;
    place(el, e.clientX, drag.grab);
    var all = tabEls();
    var idx = all.indexOf(el);
    var prev = all[idx - 1], next = all[idx + 1];
    if (prev) {
      var pr = prev.getBoundingClientRect();
      if (e.clientX < pr.left + pr.width / 2) {
        flip(prev, function () { tabsEl.insertBefore(el, prev); });
        place(el, e.clientX, drag.grab);
        return;
      }
    }
    if (next) {
      var nr = next.getBoundingClientRect();
      if (e.clientX > nr.left + nr.width / 2) {
        flip(next, function () { tabsEl.insertBefore(el, next.nextSibling); });
        place(el, e.clientX, drag.grab);
      }
    }
  }, { passive: false });

  function endDrag(e) {
    if (!drag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== drag.pid) return;
    var d = drag;
    drag = null;
    if (!d.active) return;
    suppressClick = Date.now() + 80;
    d.el.classList.remove("cr-dragging");
    d.el.style.transform = "";
    order = tabEls().map(function (t) { return t.getAttribute("data-id"); });
  }
  window.addEventListener("pointerup", endDrag, true);
  window.addEventListener("pointercancel", endDrag, true);

  tabsEl.addEventListener("click", function (e) {
    if (Date.now() < suppressClick) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
})();
