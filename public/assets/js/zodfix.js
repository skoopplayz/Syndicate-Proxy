// Late visual fixes that must win over stylesheets loaded after m3.css
// (aipage.css) or after the app's own inline styles (extension menu).
(function () {
  "use strict";
  // ---- Late stylesheet ------------------------------------------------------
  (function () {
    if (document.getElementById("synd-extra")) return;
    var st = document.createElement("style");
    st.id = "synd-extra";
    st.textContent = [
      "/* AI page: responsive scaling so idea chips wrap and nothing scrolls sideways */",
      ".page .zai-main{width:100%;max-width:1040px;margin:0 auto;padding:clamp(10px,2vw,20px) clamp(14px,4vw,32px) clamp(14px,2.4vh,24px)}",
      ".page .zai-top{min-height:52px;gap:6px}",
      ".page .zai-brand{font-size:clamp(15px,1.6vw,17px)}",
      ".page .zai-body{justify-content:center}",
      ".page .zai-home{padding:4px 0 clamp(16px,4vh,36px)}",
      ".page .zai-hello h2{font-size:clamp(22px,4.2vw,34px);line-height:1.22;padding:0 8px}",
      ".page .zai-composer{width:100%;max-width:780px;margin:0 auto}",
      ".page .zai-box{border-radius:28px;padding:clamp(12px,1.8vw,18px) clamp(10px,1.6vw,14px) clamp(8px,1.2vw,12px) clamp(14px,2.2vw,22px);gap:10px}",
      ".page .zai-model-menu{width:clamp(240px,30vw,300px);border-radius:16px}",
      ".page .zai-model-item{padding:10px 12px;border-radius:8px}",
      ".page .zai-ideas{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;padding:16px 0 0;overflow:visible;max-width:100%}",
      ".page .zai-idea{height:40px;padding:0 18px;border-radius:20px;flex:0 0 auto;font-size:14px}",
      ".page .zai-idea:hover{background:var(--m3-hover,var(--z-hover))}",
      ".page .zai-idea:active{transform:scale(.96)}",
      "@media (max-width:640px){.page .zai-main{padding:8px 12px 12px;max-width:none}.page .zai-hello h2{font-size:24px}.page .zai-ideas{gap:8px;padding-top:12px}.page .zai-idea{height:36px;padding:0 14px;font-size:13px}.page .zai-box{border-radius:26px}}",
      "@media (min-width:1200px){.page .zai-composer{max-width:820px}.page .zai-hello h2{font-size:36px}}",
      "/* Extensions page: tidy side nav and switches on small screens */",
      ".zcp .cp-side{scrollbar-width:none}",
      ".zcp .cp-side::-webkit-scrollbar{display:none}",
      ".zcp .cp-toggle{padding:0!important;min-width:0;display:block}"
    ].join("\n");
    document.head.appendChild(st);
  })();

  // ---- Extension menu: the Zodiac panel skin --------------------------------
  // siteinfo.js injects its menu stylesheet after m3.css, so add this skin after it.
  function ensureMenuSkin() {
    if (document.getElementById("synd-ext-skin")) return;
    var st = document.createElement("style");
    st.id = "synd-ext-skin";
    st.textContent = [
      "#ext-menu{width:296px;max-width:calc(100vw - 16px);padding:0;overflow:hidden;background:#1f1f1f;color:#e3e3e3;border:1px solid #444746;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.5);font:400 14px Roboto,'Google Sans Text','Segoe UI',system-ui,sans-serif}",
      "#ext-menu .xm-head{height:51px;padding:0 13px 0 20px;font-size:16px;font-weight:400;letter-spacing:0;text-transform:none;color:inherit}",
      "#ext-menu .xm-row{height:40px;padding:0 14px 0 20px;gap:0}",
      "#ext-menu .xm-manage{height:40px;padding:0 14px 0 27px;gap:17px;font-size:14px;border-top:1px solid #5e5e5e;border-radius:0 0 11px 11px}",
      "#ext-menu .xm-row:hover,#ext-menu .xm-manage:hover{background:rgba(227,227,227,.08)}",
      "#ext-menu .xm-ic{width:16px;height:16px;flex:0 0 16px;border-radius:0;background:transparent}",
      "#ext-menu .xm-ic img{object-fit:contain}",
      "#ext-menu .xm-manage .ic{width:17px;height:17px;flex:0 0 17px;color:#c4c7c5}",
      "#ext-menu .xm-ver{display:none}",
      ":root[data-theme='light'] #ext-menu{background:#fff;color:#1f1f1f;border-color:#c4c7c5;box-shadow:0 4px 16px rgba(0,0,0,.18)}",
      ":root[data-theme='light'] #ext-menu .xm-row:hover,:root[data-theme='light'] #ext-menu .xm-manage:hover{background:rgba(32,33,36,.08)}",
      ":root[data-theme='light'] #ext-menu .xm-manage{border-top-color:#c4c7c5}",
      ":root[data-theme='light'] #ext-menu .xm-manage .ic{color:#444746}",
      "@media (prefers-color-scheme: light){:root:not([data-theme='dark']) #ext-menu{background:#fff;color:#1f1f1f;border-color:#c4c7c5;box-shadow:0 4px 16px rgba(0,0,0,.18)}:root:not([data-theme='dark']) #ext-menu .xm-row:hover,:root:not([data-theme='dark']) #ext-menu .xm-manage:hover{background:rgba(32,33,36,.08)}:root:not([data-theme='dark']) #ext-menu .xm-manage{border-top-color:#c4c7c5}:root:not([data-theme='dark']) #ext-menu .xm-manage .ic{color:#444746}:root:not([data-theme='dark']) #ext-menu .ep-sub{color:#444746}}"
    ].join("\n");
    document.head.appendChild(st);
  }
  var lastMenu = null;
  function skinMenu() {
    var menu = document.getElementById("ext-menu");
    if (!menu) { lastMenu = null; return; }
    ensureMenuSkin();
    if (lastMenu === menu && menu.style.right === "45px") return;
    lastMenu = menu;
    menu.style.left = "auto";
    menu.style.right = "45px";
    menu.style.top = "84.5px";
    menu.style.width = "296px";
    menu.style.maxWidth = "calc(100vw - 16px)";
  }
  setInterval(skinMenu, 120);
  new MutationObserver(skinMenu).observe(document.documentElement, { childList: true, subtree: true });
  skinMenu();
})();
