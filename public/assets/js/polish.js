// Syndicate polish extras: Chromium-style profile avatar and tab hover cards.
(function () {
  "use strict";

  function readName() {
    try {
      var v = localStorage.getItem("syndicate.profileName");
      if (!v) return "";
      try { v = JSON.parse(v); } catch (e) {}
      return typeof v === "string" ? v.trim() : "";
    } catch (e) { return ""; }
  }

  // ---- Profile avatar: colored circle with the profile initial -------------
  var AVATAR_COLORS = ["#1a73e8", "#188038", "#d93025", "#e37400", "#9334e6", "#007b83", "#3949ab", "#c5221f"];
  var lastAvatar = "";
  function avatarColor(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
  }
  function paintAvatar() {
    var btn = document.getElementById("btn-profile");
    if (!btn) return;
    var name = readName();
    var letter = (name || "Syndicate").charAt(0).toUpperCase() || "S";
    var color = avatarColor(name || "syndicate");
    var sig = letter + "|" + color + "|" + name;
    if (sig === lastAvatar) return;
    lastAvatar = sig;
    var badge = btn.querySelector(".avatar-badge");
    if (!badge) {
      btn.innerHTML = '<span class="avatar-badge" aria-hidden="true"></span>';
      badge = btn.querySelector(".avatar-badge");
    }
    badge.textContent = letter;
    badge.style.background = "linear-gradient(135deg, " + color + " 0%, " + color + "cc 100%)";
    btn.title = name ? "Syndicate profile: " + name : "Syndicate profile";
  }

  // ---- Tab hover card (appears after a short hover, like Chromium) ---------
  var card = null, hoverTimer = 0, hoverTab = null;
  function ensureCard() {
    if (card && card.isConnected) return card;
    card = document.createElement("div");
    card.className = "tab-card";
    card.setAttribute("role", "tooltip");
    card.innerHTML = '<div class="tc-title"></div><div class="tc-url"></div>';
    document.body.appendChild(card);
    return card;
  }
  function hideCard() {
    clearTimeout(hoverTimer); hoverTimer = 0; hoverTab = null;
    if (card) card.classList.remove("on");
  }
  function showCard(tab) {
    if (!tab || !tab.isConnected) return;
    try { if (tab.matches && !tab.matches(":hover")) return; } catch (e) {}
    var title = tab.getAttribute("title") || "";
    var t = tab.querySelector(".title");
    if (!title && t) title = t.textContent || "";
    var url = "";
    if (tab.classList.contains("active")) {
      var bar = document.getElementById("urlbar");
      url = bar ? (bar.value || "").trim() : "";
      if (url === "syndicate://newtab" || url === "syndicate://newtab/") url = "";
    }
    if (!title && !url) return;
    var c = ensureCard();
    c.querySelector(".tc-title").textContent = title || url;
    var u = c.querySelector(".tc-url");
    u.textContent = url;
    u.style.display = url ? "" : "none";
    c.style.left = "0px"; c.style.top = "0px";
    c.classList.add("on");
    var r = tab.getBoundingClientRect(), cr = c.getBoundingClientRect();
    var x = Math.max(8, Math.min(r.left, window.innerWidth - cr.width - 8));
    var y = r.bottom + 6;
    if (y + cr.height > window.innerHeight - 8) y = Math.max(8, r.top - cr.height - 6);
    c.style.left = x + "px"; c.style.top = y + "px";
  }
  document.addEventListener("mouseover", function (e) {
    var tab = e.target && e.target.closest ? e.target.closest("#tabs .tab") : null;
    if (!tab) { hideCard(); return; }
    if (tab === hoverTab) return;
    hideCard();
    hoverTab = tab;
    hoverTimer = setTimeout(function () { showCard(tab); }, 520);
  });
  document.addEventListener("mouseout", function (e) {
    if (!hoverTab) return;
    var to = e.relatedTarget;
    if (!to || !hoverTab.contains(to)) hideCard();
  });
  document.addEventListener("pointerdown", hideCard, true);
  document.addEventListener("click", hideCard, true);
  document.addEventListener("wheel", hideCard, { capture: true, passive: true });
  document.addEventListener("keydown", hideCard, true);
  document.addEventListener("synd:nav", hideCard);
  window.addEventListener("scroll", hideCard, true);
  window.addEventListener("resize", hideCard);
  window.addEventListener("blur", hideCard);
  // The tab strip is re-rendered on navigation, so drop the card with it.
  var tabsEl = document.getElementById("tabs");
  if (tabsEl) new MutationObserver(hideCard).observe(tabsEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });

  setInterval(paintAvatar, 700);
  setTimeout(paintAvatar, 100);
  document.addEventListener("click", function () { setTimeout(paintAvatar, 50); }, true);
})();
