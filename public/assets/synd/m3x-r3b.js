  }, true);

  // ---- Games: add a Zodiac-style title bar to each game page -----------------
  function gameBar(p) {
    if (p.querySelector(".gmx-bar")) return;
    var pane = p.closest(".pane") || p;
    var f = p.querySelector("iframe[data-gm]");
    if (!f) return;
    var tab = pane.closest(".pane") && docTab(pane);
    var nm = (tab && (tab.querySelector(".tab-title, .title") || {}).textContent) || "";
    if (!nm) { try { nm = decodeURIComponent((p.getAttribute("data-gm") || "").split("/").pop() || ""); } catch (e) {} }
    if (!nm) nm = "Game";
    var bar = document.createElement("div");
    bar.className = "gmx-bar";
    bar.innerHTML = '<button type="button" data-g="back" title="Back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/></svg></button>' +
      '<span class="gmx-name">' + esc(nm) + '</span>' +
      '<button type="button" data-g="reload" title="Reload" aria-label="Reload"><svg viewBox="0 0 24 24"><path d="M17.65 6.35A7.95 7.95 0 0012 4a8 8 0 108 8h-2a6 6 0 11-1.76-4.24L14 10h6V4l-2.35 2.35z" fill="currentColor"/></svg></button>' +
      '<button type="button" data-g="full" title="Fullscreen" aria-label="Fullscreen"><svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" fill="currentColor"/></svg></button>';
    bar.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-g]") : null; if (!b) return;
      var a = b.getAttribute("data-g");
      if (a === "reload") { var s = f.src; f.src = "about:blank"; setTimeout(function () { f.src = s; }, 30); }
      else if (a === "full") { try { if (document.fullscreenElement) document.exitFullscreen(); else (f.requestFullscreen ? f.requestFullscreen() : f.focus()); } catch (e) {} }
      else if (a === "back") { try { history.back(); } catch (e) {} }
    });
    p.insertBefore(bar, p.firstChild);
  }
  function docTab(pane) { var id = pane.getAttribute("data-tab") || pane.id; return id ? q('#tabs [data-tab="' + id + '"], #tabs .tab[data-id="' + id + '"]') : null; }

  // ---- Recent tabs dropdown in the address bar ------------------------------
  var rtx = null, rtxFor = null;
  function closeRtx() { if (rtx) { rtx.remove(); rtx = null; rtxFor = null; } }
  function tabsList() {
    return qa("#tabs .tab").map(function (t) {
      var tt = t.querySelector(".tab-title, .title");
      return { el: t, title: tt ? tt.textContent.trim() : (t.title || ""), active: t.classList.contains("active") };
    }).filter(function (x) { return x.title; });
  }
  function openRtx(bar) {
    closeRtx();
    var tabs = tabsList(); if (!tabs.length) return;
    rtx = document.createElement("div"); rtx.className = "rtx-menu"; rtx.setAttribute("role", "listbox");
    rtx.innerHTML = '<div class="rtx-hd">Recent tabs</div>' + tabs.map(function (t, i) {
      return '<div class="rtx-row' + (t.active ? " on" : "") + '" role="option" data-i="' + i + '"><span class="rtx-fav"></span><span class="rtx-t">' + esc(t.title) + '</span><span class="rtx-u">' + (t.active ? "Current tab" : "Switch to tab") + '</span></div>';
    }).join("");
    document.body.appendChild(rtx);
    var r = bar.getBoundingClientRect(), m = rtx.getBoundingClientRect();
    rtx.style.left = Math.max(8, r.left) + "px";
    rtx.style.top = Math.min(window.innerHeight - m.height - 8, r.bottom + 6) + "px";
    rtx.addEventListener("mousedown", function (ev) {
      var row = ev.target.closest ? ev.target.closest("[data-i]") : null; if (!row) return;
      ev.preventDefault();
      var t = tabs[+row.getAttribute("data-i")]; if (t) t.el.click();
      closeRtx();
    });
    rtxFor = bar;
  }
  document.addEventListener("focusin", function (ev) {
    var b = ev.target;
    if (!b || b.id !== "urlbar") return;
    if ((b.value || "").trim()) return;
    setTimeout(function () { if (document.activeElement === b && !(b.value || "").trim()) openRtx(b); }, 60);
  }, true);
  document.addEventListener("input", function (ev) { if (ev.target && ev.target.id === "urlbar") closeRtx(); }, true);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeRtx(); }, true);
  document.addEventListener("mousedown", function (ev) {
    if (!rtx) return;
    if (rtx.contains(ev.target) || ev.target === rtxFor) return;
    closeRtx();
  }, true);

  function tick() {
    try { keepChats(); } catch (e) {}
    try { qa("#viewport .pane[data-gm] .page, #viewport .page[data-gm]").forEach(gameBar); } catch (e) {}
    try { qa("#viewport .page[data-gm]").forEach(gameBar); } catch (e) {}
  }
  setInterval(tick, 350);
  setTimeout(tick, 400);
})();
