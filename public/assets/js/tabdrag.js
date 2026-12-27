// Smooth tab dragging. A drag moves the tab with the pointer and slides the
// other tabs out of the way. On release the new order goes to the app with
// window.__syndSetTabOrder(ids): the app sorts its own tab list and redraws.
(function () {
  var tabsEl = document.getElementById("tabs");
  if (!tabsEl) return;
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function tabEls() {
    return [].slice.call(tabsEl.children).filter(function (el) {
      return el.classList && el.classList.contains("tab") && el.hasAttribute("data-id");
    });
  }
  function ids() {
    return tabEls().map(function (el) { return Number(el.getAttribute("data-id")); }).filter(function (n) { return !isNaN(n); });
  }

  function place(el, pointerX, grab) {
    var left = tabsEl.getBoundingClientRect().left + el.offsetLeft;
    el.style.transform = "translateX(" + ((pointerX - grab) - left) + "px)";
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
    drag = { el: el, pid: e.pointerId, grab: e.clientX - r.left, startX: e.clientX, active: false, changed: false };
  });

  window.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.active) {
      if (Math.abs(e.clientX - drag.startX) < 6) return;
      drag.active = true;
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
        drag.changed = true;
        place(el, e.clientX, drag.grab);
        return;
      }
    }
    if (next) {
      var nr = next.getBoundingClientRect();
      if (e.clientX > nr.left + nr.width / 2) {
        flip(next, function () { tabsEl.insertBefore(el, next.nextSibling); });
        drag.changed = true;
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
    if (!d.changed) return;
    try {
      if (typeof window.__syndSetTabOrder === "function") window.__syndSetTabOrder(ids());
    } catch (err) {}
  }
  window.addEventListener("pointerup", endDrag, true);
  window.addEventListener("pointercancel", endDrag, true);

  tabsEl.addEventListener("click", function (e) {
    if (Date.now() < suppressClick) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
})();
