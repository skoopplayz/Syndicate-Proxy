/* ===== Round 4: real AI logos, Material icons, AI Mode pill, no Cloud tab, Web Store, Stadia hero ===== */
(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var IC = {
    tune: '<svg class="mat-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" fill="currentColor"/></svg>',
    schedule: '<svg class="mat-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" fill="currentColor"/></svg>',
    cloud: '<svg class="mat-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" fill="currentColor"/></svg>',
    sync: '<svg class="mat-ic mat-spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.79-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.44.84.7 1.79.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z" fill="currentColor"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" fill="currentColor"/><path d="M19 14l.9 2.1L22 17l-2.2.9L19 20l-.9-2.1L16 17l2.1-.9z" fill="currentColor" opacity=".85"/></svg>'
  };
  var LOGO = [[/claude|anthropic/i, "anthropic.com"], [/mistral/i, "mistral.ai"], [/gemma|google/i, "google.com"], [/gpt|openai|oss/i, "openai.com"], [/tinfoil/i, "tinfoil.sh"]];
  function domainOf(name, prov) {
    var s = (name || "") + " " + (prov || "");
    for (var i = 0; i < LOGO.length; i++) if (LOGO[i][0].test(s)) return LOGO[i][1];
    return "openai.com";
  }
  function favUrl(d) { return "/api/favicon?u=" + encodeURIComponent(d); }

  // ---- AI model logos --------------------------------------------------------
  function aiLogos() {
    var btn = q(".ai-model-btn"); if (!btn) return;
    var nmEl = btn.querySelector(".ai-model-name"); var nm = nmEl ? nmEl.textContent : "";
    var prov = ""; var on = q(".ai-model-item.on"); if (on) { var pe = on.querySelector(".zai-mi-prov"); if (pe) prov = pe.textContent; }
    var want = favUrl(domainOf(nm, prov));
    var dot = btn.querySelector(".ai-dot");
    if (!dot) { dot = document.createElement("span"); dot.className = "ai-dot"; btn.insertBefore(dot, btn.firstChild); }
    if (dot.getAttribute("data-logo") !== want) {
      dot.setAttribute("data-logo", want); dot.textContent = "";
      var im = document.createElement("img"); im.alt = ""; im.width = 18; im.height = 18; im.src = want;
      im.onerror = function () { dot.textContent = (nm || "A").charAt(0); };
      dot.appendChild(im);
    }
    qa(".ai-model-item").forEach(function (it) {
      if (it.querySelector(".ai-log")) return;
      var n = it.querySelector(".zai-mi-name"), p = it.querySelector(".zai-mi-prov");
      var name = n ? n.textContent : "", pv = p ? p.textContent : "";
      var img = document.createElement("img"); img.className = "ai-log"; img.alt = ""; img.src = favUrl(domainOf(name, pv));
      var box = document.createElement("span"); box.className = "ai-mi-txt";
      if (n) box.appendChild(n); if (p) box.appendChild(p);
      it.insertBefore(img, it.firstChild); it.appendChild(box);
    });
  }

  // ---- Chrome site controls icon: Material "tune" (replaces the old lock) ----
  function siteIcon() {
    var b = document.getElementById("site-ctl"); if (!b) return;
    if (!b.getAttribute("data-mat-tune")) {
      b.setAttribute("data-mat-tune", "1");
      qa(".ic, svg", b).forEach(function (el) { if (!el.classList.contains("mat-ic")) el.classList.add("old-site-ic"); });
      b.insertAdjacentHTML("afterbegin", IC.tune);
    }
  }

  // ---- AI Mode pill in the omnibox -------------------------------------------
  function aiPill() {
    var om = q("#omnibox"); if (!om || q(".aim-pill", om)) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "aim-pill"; btn.title = "AI Mode"; btn.innerHTML = IC.spark + "<span>AI Mode</span>";
    btn.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var bar = document.getElementById("urlbar"); var txt = bar && bar.value ? bar.value.trim() : "";
      if (bar && /^syndicate:|^https?:/.test(txt)) txt = "";
      try { if (txt) sessionStorage.setItem("syndicate.ai.query", txt); } catch (e) {}
      if (bar) { bar.value = "syndicate://ai"; bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); }
    });
    om.appendChild(btn);
  }

  // ---- Games: remove Cloud tab and cloud cards -------------------------------
  function noCloud() {
    qa('.zgames [data-gs-src="cloud"]').forEach(function (b) { b.remove(); });
    qa('.zgames .gs-card[data-url]').forEach(function (c) {
      var u = c.getAttribute("data-url") || "";
      if (u.indexOf("syndicate://cloud") === 0 || /stratus\.html/i.test(u)) c.remove();
    });
  }

  // ---- Games: Stadia hero art from the first real cover ----------------------
  function stadiaHero() {
    var head = q(".zgames .zapps-head"); if (!head || head.getAttribute("data-art")) return;
    var img = q(".zgames .gs-card .gs-cover img, .zgames .gm2-card .gm2-thumb img");
    if (img && img.src) { head.style.setProperty("--stadia-art", 'url("' + img.src + '")'); head.setAttribute("data-art", "1"); }
  }

  // ---- Syndicate Cloud iframe: Material UI icons -----------------------------
  function materialCloud() {
    var sp = q(".cloud-spin"); if (sp && !sp.classList.contains("mat-host")) { sp.classList.add("mat-host"); sp.innerHTML = IC.cloud; }
    qa(".cloud-frame").forEach(function (fr) {
      var d; try { d = fr.contentDocument; } catch (e) { return; }
      if (!d || !d.documentElement) return;
      function host(el, html) { if (el && !el.classList.contains("mat-host")) { el.classList.add("mat-host"); el.innerHTML = html; } }
      host(d.getElementById("launchSpinner"), IC.sync);
      qa(".connecting .spinner", d).forEach(function (s) { host(s, IC.cloud); });
      var tm = d.getElementById("timer");
      if (tm && !tm.classList.contains("mat-host")) { tm.classList.add("mat-host"); tm.insertAdjacentHTML("afterbegin", IC.schedule); }
      var qw = q(".quality-wrap", d);
      if (qw && !qw.getAttribute("data-mat")) { qw.setAttribute("data-mat", "1"); qw.insertAdjacentHTML("afterbegin", IC.tune); }
    });
  }

  function tick() {
    try { aiLogos(); } catch (e) {}
    try { siteIcon(); } catch (e) {}
    try { aiPill(); } catch (e) {}
    try { noCloud(); } catch (e) {}
    try { stadiaHero(); } catch (e) {}
    try { materialCloud(); } catch (e) {}
  }
  setInterval(tick, 450);
  setTimeout(tick, 350);
})();
