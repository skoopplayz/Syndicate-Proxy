// Shared Chromium chrome behaviour: embedded-page detection, kebab menu, window controls, reload, settings nav.
(() => {
  const root = document.documentElement;
  const isTabsShell = Boolean(document.getElementById("tab-view"));

  // Pages loaded inside the tabs shell iframe hide their own browser chrome.
  try {
    if (window.frameElement && window.frameElement.closest("#frame-container")) root.classList.add("embedded");
  } catch {}

  // Reload button on static pages.
  const reloadBtn = document.getElementById("reload-btn");
  reloadBtn?.addEventListener("click", () => location.reload());

  // Kebab menu.
  const menuBtn = document.getElementById("menu-btn");
  const menu = document.getElementById("chrome-menu");
  const closeMenu = () => {
    if (menu) menu.hidden = true;
    menuBtn?.setAttribute("aria-expanded", "false");
  };
  if (menuBtn && menu) {
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.addEventListener("click", event => {
      event.stopPropagation();
      const open = menu.hidden;
      menu.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", event => {
      if (!menu.hidden && !menu.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeMenu();
    });
  }

  // Window controls (decorative, like a real desktop Chromium window).
  const setMinimized = minimized => {
    root.classList.toggle("chrome-minimized", minimized);
    closeMenu();
  };
  for (const btn of document.querySelectorAll("[data-win]")) {
    btn.addEventListener("click", async () => {
      const action = btn.dataset.win;
      if (action === "min") {
        setMinimized(true);
        return;
      }
      if (action === "max") {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await root.requestFullscreen();
        } catch {}
        return;
      }
      if (action === "close") {
        window.close();
        try {
          if (window.top !== window.self) {
            window.top.location.reload();
            return;
          }
        } catch {}
        history.length > 1 ? history.back() : location.reload();
      }
    });
  }
  document.getElementById("restore-window")?.addEventListener("click", () => setMinimized(false));

  // Focus the omnibox on the New Tab page, like Chromium does.
  if (document.body.classList.contains("ntp-page")) {
    const input = document.getElementById("input");
    if (input) {
      requestAnimationFrame(() => {
        input.focus({ preventScroll: true });
      });
    }
  }

  // Settings sidebar active state.
  const navLinks = Array.from(document.querySelectorAll(".settings-nav a"));
  if (navLinks.length) {
    const activate = link => {
      for (const l of navLinks) l.classList.toggle("nav-active", l === link);
    };
    activate(navLinks[0]);
    for (const link of navLinks) {
      link.addEventListener("click", () => activate(link));
    }
  }

  // Browser shell extras: kebab "New tab" item and bookmark / menu navigation into the active tab.
  if (isTabsShell) {
    const newTabButton = document.getElementById("menu-new-tab");
    newTabButton?.addEventListener("click", () => {
      closeMenu();
      document.getElementById("add-tab")?.click();
    });
    for (const link of document.querySelectorAll("#tabs-bookmarks .bookmark, #chrome-menu a.menu-item, .new-tab-btn")) {
      link.addEventListener("click", event => {
        event.preventDefault();
        closeMenu();
        if (typeof window.openInternalInTab === "function") window.openInternalInTab(link.getAttribute("href"));
      });
    }
  }
})();
