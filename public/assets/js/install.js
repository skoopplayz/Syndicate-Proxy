// Install Syndicate as an app: manifest + install prompt.
(function () {
  "use strict";
  var deferred = null, banner = null, done = false;
  var LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#EA4335"/><circle cx="24" cy="24" r="11" fill="#fff"/><circle cx="24" cy="24" r="8.6" fill="#EA4335"/><path d="M24 3a21 21 0 0121 21h-9a12 12 0 00-12-12z" fill="#B3261E"/></svg>';
  function ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(m) {
    try { if (window.SyndChrome && window.SyndChrome.toast) { window.SyndChrome.toast(m); return; } } catch (e) {}
    var el = document.getElementById("toast");
    if (el) { el.textContent = m; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(function () { el.hidden = true; }, 2400); }
  }
  function isStandalone() {
    try { return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true; } catch (e) { return false; }
  }
  var style = document.createElement("style");
  style.id = "synd-install-css";
  style.textContent =
    "#synd-install{position:fixed;left:16px;bottom:16px;z-index:1900;display:flex;align-items:center;gap:14px;max-width:min(420px,calc(100vw - 32px));padding:14px 14px 14px 16px;border-radius:20px;background:var(--cr-card,#fff);color:var(--cr-text,#202124);border:1px solid var(--cr-sep,rgba(128,128,128,.28));box-shadow:0 4px 10px rgba(0,0,0,.12),0 16px 40px rgba(0,0,0,.22);font:400 13.5px/1.4 Roboto,'Segoe UI',system-ui,sans-serif;animation:syndInstIn .28s cubic-bezier(.2,0,0,1) both}" +
    "@keyframes syndInstIn{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}" +
    "#synd-install .si-logo{width:40px;height:40px;flex:0 0 40px;border-radius:12px;background:#fff;display:grid;place-items:center;box-shadow:0 1px 3px rgba(0,0,0,.18)}" +
    "#synd-install .si-logo svg{width:30px;height:30px;display:block}" +
    "#synd-install .si-txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}" +
    "#synd-install .si-t{font-weight:500;font-size:14.5px}" +
    "#synd-install .si-s{color:var(--cr-text-2,#5f6368);font-size:12.5px}" +
    "#synd-install .si-acts{display:flex;align-items:center;gap:6px;flex:0 0 auto}" +
    "#synd-install button{height:36px;padding:0 14px;border:0;border-radius:18px;background:transparent;color:var(--cr-primary,#0b57d0);font:500 13px/1 inherit;cursor:pointer;transition:background-color .15s ease,transform .15s ease}" +
    "#synd-install button:hover{background:color-mix(in srgb,var(--cr-primary,#0b57d0) 10%,transparent)}" +
    "#synd-install button:active{transform:scale(.96)}" +
    "#synd-install button.primary{background:var(--cr-primary,#0b57d0);color:#fff}" +
    "#synd-install button.primary:hover{filter:brightness(1.07);background:var(--cr-primary,#0b57d0)}" +
    "#synd-install[hidden]{display:none!important}";
  document.head.appendChild(style);

  function closeBanner() { if (banner) { banner.hidden = true; } }
  function showBanner() {
    if (done || isStandalone() || banner) return;
    if (ls("syndicate.installDismissed", 0)) return;
    banner = document.createElement("div");
    banner.id = "synd-install";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Install Syndicate");
    banner.innerHTML = '<span class="si-logo">' + LOGO + '</span><span class="si-txt"><span class="si-t">Install Syndicate</span><span class="si-s">Open Syndicate as an app on this device.</span></span><span class="si-acts"><button type="button" data-inst-dismiss>Not now</button><button type="button" class="primary" data-inst-go>Install</button></span>';
    document.body.appendChild(banner);
    banner.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.closest("[data-inst-dismiss]")) { lsSet("syndicate.installDismissed", 1); closeBanner(); return; }
      if (t.closest("[data-inst-go]")) install();
    });
  }
  function install() {
    if (!deferred) {
      toast(location.protocol === "https:" ? "Use the browser menu: Install app or Add to Home Screen." : "App install needs HTTPS in a supported browser.");
      return;
    }
    var p = deferred; deferred = null;
    try { p.prompt(); } catch (e) {}
    Promise.resolve(p.userChoice).then(function (c) {
      if (c && c.outcome === "accepted") { done = true; closeBanner(); toast("Installing Syndicate…"); }
    }).catch(function () {});
  }
  window.addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); deferred = ev; showBanner(); });
  window.addEventListener("appinstalled", function () { done = true; deferred = null; closeBanner(); toast("Syndicate was installed"); });
  window.__syndInstall = install;
  window.__syndCanInstall = function () { return !!deferred; };
  // Show the prompt once after the page settles, or when beforeinstallprompt fires.
  setTimeout(function () { if (deferred) showBanner(); }, 2500);
  setInterval(function () { if (deferred && !banner && !ls("syndicate.installDismissed", 0)) showBanner(); }, 1500);
})();
