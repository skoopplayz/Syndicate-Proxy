/* Round 10: smooth shell motion. One-time page entrance (no replay on tab switch),
   tab hover-card cleanup, and the tab strip motion stylesheet. */
(function () {
  "use strict";
  try {
    if (!document.getElementById("synd-r10-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r10-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r10.css";
      (document.head || document.documentElement).appendChild(lk);
    }
  } catch (e) {}
  // Pages animate once when they are created, never again when you switch tabs.
  function mark(page) {
    if (!page || page.nodeType !== 1 || page.__r10in) return;
    page.__r10in = 1;
    var ntp = page.classList.contains("ntp") ? page : page.querySelector(".ntp");
    page.classList.add("r10-in");
    if (ntp) ntp.classList.add("r10-in");
    setTimeout(function () { page.classList.remove("r10-in"); if (ntp) ntp.classList.remove("r10-in"); }, 420);
  }
  var vp = document.getElementById("viewport");
  if (vp) {
    var old = vp.querySelectorAll(".pane > .page");
    for (var i = 0; i < old.length; i++) old[i].__r10in = 1;
    new MutationObserver(function (ms) {
      for (var m = 0; m < ms.length; m++) {
        var added = ms[m].addedNodes;
        for (var n = 0; n < added.length; n++) {
          var el = added[n]; if (el.nodeType !== 1) continue;
          if (el.classList && el.classList.contains("page")) mark(el);
          else if (el.querySelectorAll) { var ps = el.querySelectorAll(".page"); for (var p = 0; p < ps.length; p++) mark(ps[p]); }
        }
      }
    }).observe(vp, { childList: true, subtree: true });
  }
  // Drop a stale tab hover card when the pointer is no longer over a tab.
  function hideTip() {
    if (document.querySelector("#tabs .tab:hover")) return;
    var cards = document.querySelectorAll(".tab-card.on");
    for (var i = 0; i < cards.length; i++) cards[i].classList.remove("on");
  }
  document.addEventListener("click", hideTip, true);
  document.addEventListener("wheel", hideTip, { capture: true, passive: true });
  document.addEventListener("synd:nav", hideTip);
  window.addEventListener("blur", hideTip);
  var tabsEl = document.getElementById("tabs");
  if (tabsEl) new MutationObserver(hideTip).observe(tabsEl, { childList: true });
  setInterval(function () { try { hideTip(); } catch (e) {} }, 500);
})();
