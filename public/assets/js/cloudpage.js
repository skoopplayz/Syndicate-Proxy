// Syndicate Cloud page: the cloud gaming page at syndicate://cloud. The page is
// a full-bleed frame around /assets/cloud.html (same origin), which carries the
// Material 3 top bar, search and game grid.
(function () {
  "use strict";
  var LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#EA4335"/><circle cx="24" cy="24" r="11" fill="#fff"/><circle cx="24" cy="24" r="8.6" fill="#EA4335"/><path d="M24 3a21 21 0 0121 21h-9a12 12 0 00-12-12z" fill="#B3261E"/></svg>';
  var ICON = LOGO.replace("<svg ", '<svg class="ic" width="16" height="16" ');
  var PAGE = '<div class="cloud-wrap">' +
    '<iframe class="cloud-frame" src="/assets/cloud.html" title="Syndicate Cloud" allow="autoplay; fullscreen; pointer-lock; gamepad; microphone; camera" allowfullscreen></iframe>' +
    '<div class="cloud-load" aria-hidden="true"><span class="cloud-spin"></span></div>' +
    '</div>';
  try {
    var st = document.createElement("style");
    st.id = "synd-cloud-style";
    st.textContent =
      ".cloud-wrap{position:relative;flex:1 1 auto;height:100%;min-height:0;display:flex;flex-direction:column;width:100%;max-width:none;margin:0;padding:0;background:var(--cr-bg)}" +
      ".cloud-frame{flex:1 1 auto;width:100%;min-height:0;border:0;display:block;background:var(--cr-bg);opacity:0;transition:opacity .28s var(--m3-ease, ease)}" +
      ".cloud-wrap.ready .cloud-frame{opacity:1}" +
      ".cloud-load{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:var(--cr-bg);transition:opacity .28s ease}" +
      ".cloud-wrap.ready .cloud-load{opacity:0;pointer-events:none}" +
      ".cloud-spin{width:38px;height:38px;border-radius:50%;border:3px solid color-mix(in srgb,var(--cr-primary,#0b57d0) 22%,transparent);border-top-color:var(--cr-primary,#0b57d0);animation:syndCloudSpin .8s linear infinite}" +
      "@keyframes syndCloudSpin{to{transform:rotate(360deg)}}" +
      "@media (prefers-reduced-motion: reduce){.cloud-spin{animation:none}}";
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
    page.className = "page cloud-page";
    page.style.padding = "0";
    page.innerHTML = PAGE;
    var wrap = page.querySelector(".cloud-wrap");
    var fr = page.querySelector(".cloud-frame");
    var brand = function () {
      try {
        var d = fr.contentDocument; if (!d) return;
        if (!d.getElementById("synd-cloud-brand")) {
          var st2 = d.createElement("style"); st2.id = "synd-cloud-brand";
          st2.textContent = ".brand-ic,.lb-mark{background:transparent!important;border-radius:0!important;padding:0!important;display:grid!important;place-items:center}.brand-ic{width:32px!important;height:32px!important}.brand-ic svg{width:32px!important;height:32px!important}.lb-mark{width:30px!important;height:30px!important}.lb-mark svg{width:30px!important;height:30px!important}";
          d.head.appendChild(st2);
        }
        var svgs = d.querySelectorAll(".brand-ic svg, .lb-mark svg");
        for (var i = 0; i < svgs.length; i++) if (!svgs[i].getAttribute("data-synd-logo")) { svgs[i].outerHTML = LOGO.replace("<svg ", '<svg data-synd-logo="1" '); }
        var fav = d.querySelector('link[rel="icon"]');
        if (fav) fav.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Ccircle cx='24' cy='24' r='21' fill='%23EA4335'/%3E%3Ccircle cx='24' cy='24' r='11' fill='%23fff'/%3E%3Ccircle cx='24' cy='24' r='8.6' fill='%23EA4335'/%3E%3C/svg%3E";
      } catch (e) {}
    };
    var done = function () { brand(); if (wrap) wrap.classList.add("ready"); };
    fr.addEventListener("load", done);
    setTimeout(done, 8000);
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
