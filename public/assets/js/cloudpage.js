// Syndicate Cloud page: shows the cloud gaming page inside the browser at
// syndicate://cloud. It reuses the backend launcher script in a same-origin frame.
(function () {
  "use strict";
  var ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.35 10.04A7.49 7.49 0 0012 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 000 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" fill="currentColor"/></svg>';
  var PAGE = '<div class="cp cloud-wrap"><div class="cp-head">' + ICON + '<h1>Syndicate Cloud</h1></div>' +
    '<iframe class="cloud-frame" src="/assets/cloud.html" title="Syndicate Cloud" allow="autoplay; fullscreen; pointer-lock; gamepad; microphone; camera" allowfullscreen></iframe></div>';
  try {
    var st = document.createElement("style");
    st.textContent = ".cloud-wrap{max-width:none;padding:0;height:100%;display:flex;flex-direction:column}" +
      ".cloud-wrap .cp-head{flex:0 0 auto;gap:10px;padding:16px 24px 12px;margin:0;border-bottom:1px solid var(--cr-sep)}" +
      ".cloud-wrap .cp-head .ic{width:22px;height:22px;color:var(--cr-text-2)}" +
      ".cloud-frame{flex:1 1 auto;width:100%;min-height:0;border:0;display:block;background:var(--cr-bg)}";
    document.head.appendChild(st);
  } catch (e) {}
  function isCloud() {
    var bar = document.getElementById("urlbar");
    var u = bar ? (bar.value || "").trim() : "";
    return u === "syndicate://cloud" || u === "syndicate://cloud/";
  }
  function cloudPage() {
    if (!isCloud()) return;
    var panes = document.querySelectorAll("#viewport .pane.active .page");
    if (!panes.length) return;
    var page = panes[panes.length - 1];
    if (page.querySelector(".cloud-wrap")) return;
    page.className = "page";
    page.innerHTML = PAGE;
  }
  function labelTab() {
    if (!isCloud()) return;
    var tab = document.querySelector("#tabs .tab.active");
    if (!tab) return;
    var t = tab.querySelector(".title");
    if (t && t.textContent !== "Syndicate Cloud") t.textContent = "Syndicate Cloud";
    var f = tab.querySelector(".favicon");
    if (f && !f.querySelector("[data-cloud-ic]")) f.innerHTML = ICON.replace("<svg ", '<svg data-cloud-ic="1" ');
    if (tab.getAttribute("title") !== "Syndicate Cloud") tab.setAttribute("title", "Syndicate Cloud");
    if (document.title !== "Syndicate Cloud - Syndicate") document.title = "Syndicate Cloud - Syndicate";
  }
  function tick() { cloudPage(); labelTab(); }
  var timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(tick, 40); }
  var tabsEl = document.getElementById("tabs");
  if (tabsEl) new MutationObserver(schedule).observe(tabsEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === "Escape") schedule(); }, true);
  setInterval(tick, 350);
  setTimeout(tick, 80);
})();
