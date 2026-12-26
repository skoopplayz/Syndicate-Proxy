// Syndicate extras: apps grid, GM Shelf games catalog, Syndicate Cloud gaming,
// Developer mode and the startup profiles page.
(function () {
  try {
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/css/aipage.css"; document.head.appendChild(l);
    var l2 = document.createElement("link"); l2.rel = "stylesheet"; l2.href = "/assets/css/profiles.css"; document.head.appendChild(l2);
    var l3 = document.createElement("link"); l3.rel = "stylesheet"; l3.href = "/assets/css/gmshelf.css"; document.head.appendChild(l3);
  } catch (e) {}
  var APPS = [
    ["Discord", "https://discord.com/app", "Chat and voice for communities."],
    ["Spotify", "https://open.spotify.com/", "Music and podcasts."],
    ["YouTube", "https://www.youtube.com/", "Videos and live streams."],
    ["Twitch", "https://www.twitch.tv/", "Live streaming."],
    ["Reddit", "https://www.reddit.com/", "Communities and posts."],
    ["X", "https://x.com/", "Posts and news."],
    ["TikTok", "https://www.tiktok.com/", "Short videos."],
    ["Instagram", "https://www.instagram.com/", "Photos and reels."],
    ["Snapchat", "https://web.snapchat.com/", "Messages on the web."],
    ["Pinterest", "https://www.pinterest.com/", "Ideas and boards."],
    ["WhatsApp", "https://web.whatsapp.com/", "Messages on the web."],
    ["Telegram", "https://web.telegram.org/", "Messages on the web."],
    ["Messenger", "https://www.messenger.com/", "Chat with friends."],
    ["Gmail", "https://mail.google.com/", "Email in the browser."],
    ["Outlook", "https://outlook.live.com/mail/", "Email from Microsoft."],
    ["Google Drive", "https://drive.google.com/", "Files in the cloud."],
    ["Google Docs", "https://docs.google.com/", "Documents in the browser."],
    ["Google Sheets", "https://sheets.google.com/", "Spreadsheets in the browser."],
    ["Notion", "https://www.notion.so/", "Notes and planning."],
    ["Trello", "https://trello.com/", "Boards and tasks."],
    ["Slack", "https://app.slack.com/client", "Team chat."],
    ["Zoom", "https://app.zoom.us/wc", "Video meetings."],
    ["Canva", "https://www.canva.com/", "Posters, slides and graphics."],
    ["Figma", "https://www.figma.com/", "Design and prototype."],
    ["Excalidraw", "https://excalidraw.com/", "Hand-drawn whiteboard."],
    ["Tldraw", "https://www.tldraw.com/", "Quick shared whiteboard."],
    ["Photopea", "https://www.photopea.com/", "Image editor."],
    ["GitHub", "https://github.com/", "Code and projects."],
    ["Stack Overflow", "https://stackoverflow.com/", "Answers for programmers."],
    ["CodePen", "https://codepen.io/pen/", "Front-end playground."],
    ["Replit", "https://replit.com/", "Code in the browser."],
    ["Wikipedia", "https://www.wikipedia.org/", "Free encyclopedia."],
    ["Google Maps", "https://maps.google.com/", "Maps and directions."],
    ["Google Translate", "https://translate.google.com/", "Translate text."],
    ["Duolingo", "https://www.duolingo.com/", "Learn languages."],
    ["Khan Academy", "https://www.khanacademy.org/", "Free lessons."],
    ["SoundCloud", "https://soundcloud.com/", "Music and audio."],
    ["Netflix", "https://www.netflix.com/", "Films and series."],
    ["Hulu", "https://www.hulu.com/", "Films and TV."],
    ["Prime Video", "https://www.primevideo.com/", "Films and TV from Amazon."],
    ["Disney+", "https://www.disneyplus.com/", "Films and series."],
    ["Roblox", "https://www.roblox.com/", "Games and worlds."],
    ["now.gg", "https://now.gg/", "Play mobile games in the cloud."],
    ["Itch.io", "https://itch.io/", "Indie games."],
    ["IMDb", "https://www.imdb.com/", "Films and ratings."],
    ["Letterboxd", "https://letterboxd.com/", "Film diary and lists."],
    ["Amazon", "https://www.amazon.com/", "Online shop."],
    ["eBay", "https://www.ebay.com/", "Online marketplace."],
  ];
  var GS_SOURCES = [["all", "Games"], ["cloud", "Cloud Gaming"]];
  var gsData = null, gsLoading = null;
  function gsLoad() {
    if (gsData) return Promise.resolve(gsData);
    if (!gsLoading) gsLoading = fetch("/api/gmshelf").then(function (r) { return r.json(); }).then(function (d) { gsData = (d && d.games) || []; return gsData; }).catch(function (e) { gsLoading = null; throw e; });
    return gsLoading;
  }
  function gsCard(g) {
    var letter = (g.name || "?").charAt(0).toUpperCase() || "?";
    var img = g.img ? '<img loading="lazy" src="' + esc(g.img) + '" alt="" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'gs-noimg\')">' : "";
    return '<button class="app-card gs-card" data-url="' + esc(g.url) + '" title="' + esc(g.name) + '"><span class="gs-cover' + (g.img ? "" : " gs-noimg") + '">' + img + '<span class="gs-fb">' + esc(letter) + '</span></span><span class="app-text"><span class="app-name">' + esc(g.name) + '</span><span class="app-desc">' + esc(g.src) + '</span></span></button>';
  }
  function gsInit(grid) {
    grid.innerHTML = '<div class="gs-bar"><div class="searchbox gs-search"><input class="gs-q" type="search" placeholder="Search games" aria-label="Search games"></div><span class="gs-count">Loading games…</span></div>' +
      '<div class="games-tabs gs-tabs">' + GS_SOURCES.map(function (s, i) { return '<button class="games-tab' + (i === 0 ? " on" : "") + '" data-gtab="' + s[0] + '" data-gs-src="' + s[0] + '">' + esc(s[1]) + '</button>'; }).join("") + '</div>' +
      '<div class="gs-grid" data-gs-grid></div><div class="gs-more-wrap"><button class="btn gs-more" data-gs-more hidden>Show more games</button></div>';
    var qEl = grid.querySelector(".gs-q"), gEl = grid.querySelector("[data-gs-grid]"), cEl = grid.querySelector(".gs-count"), moreEl = grid.querySelector("[data-gs-more]");
    var st = { src: "all", q: "", shown: 120 };
    function draw() {
      if (st.src === "cloud") {
        gEl.innerHTML = GAME_SOURCES[0][1].map(card).join("");
        cEl.textContent = GAME_SOURCES[0][1].length + " cloud services";
        moreEl.hidden = true;
        return;
      }
      if (!gsData) return;
      var q = st.q.toLowerCase();
      var list = gsData.filter(function (g) { return (st.src === "all" || g.src === st.src) && (!q || g.name.toLowerCase().indexOf(q) >= 0); });
      cEl.textContent = list.length + (list.length === 1 ? " game" : " games");
      gEl.innerHTML = list.slice(0, st.shown).map(gsCard).join("") || '<div class="empty">No games match that search.</div>';
      moreEl.hidden = list.length <= st.shown;
      moreEl.textContent = "Show more games (" + Math.max(0, list.length - st.shown) + " left)";
    }
    gsLoad().then(function () { draw(); }).catch(function (e) { cEl.textContent = "Could not load games"; gEl.innerHTML = '<div class="empty">Could not load the GM Shelf catalog: ' + esc(String((e && e.message) || e)) + '</div>'; });
    qEl.addEventListener("input", function () { st.q = qEl.value.trim(); st.shown = 120; draw(); });
    grid.querySelector(".gs-tabs").addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("[data-gs-src]") : null;
      if (!t) return;
      ev.stopPropagation();
      st.src = t.getAttribute("data-gs-src"); st.shown = 120;
      grid.querySelectorAll("[data-gs-src]").forEach(function (b) { b.classList.toggle("on", b === t); });
      draw();
    }, true);
    moreEl.addEventListener("click", function () { st.shown += 180; draw(); });
  }
  var OFFHOST = ["syndicate-proxy.onrender.com"];
  var GAME_SOURCES = [
    ["Cloud Gaming", [
      ["Syndicate Cloud", "syndicate://cloud", "Stream PC games in the cloud from the Syndicate Cloud page."],
      ["RaccoonGame (Stratus)", "https://syndicate-proxy.onrender.com/stratus.html", "RaccoonGame sessions through Stratus."],
    ]],
  ];
  function devMode() { try { return localStorage.getItem("syndicate.devMode") === "1"; } catch (e) { return false; } }
  function setDevMode(on) { try { localStorage.setItem("syndicate.devMode", on ? "1" : "0"); } catch (e) {} }
  function getProfiles() { try { var p = JSON.parse(localStorage.getItem("syndicate.profiles") || "[]"); if (Array.isArray(p)) return p; } catch (e) {} return []; }
  function saveProfiles(p) { try { localStorage.setItem("syndicate.profiles", JSON.stringify(p)); } catch (e) {} }
  function activeProfile() { try { return localStorage.getItem("syndicate.profileName") || ""; } catch (e) { return ""; } }
  function host(u) { try { return new URL(u).hostname; } catch (e) { return ""; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fav(u) {
    var h = host(u);
    if (!h) return "";
    var fb = (h.replace(/^www\./, "")[0] || "W").toUpperCase();
    return '<img class="fav-img" src="/api/favicon?u=' + encodeURIComponent(h) + '" alt="" data-fb="' + esc(fb) + '">';
  }
  function cloudIcon() { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.35 10.04A7.49 7.49 0 0012 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 000 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" fill="currentColor"/></svg>'; }
  function card(a) {
    var ico = a[1].indexOf("syndicate://cloud") === 0 ? cloudIcon() : fav(a[1]);
    return '<button class="app-card" data-url="' + esc(a[1]) + '"><span class="favicon">' + ico + '</span><span class="app-text"><span class="app-name">' + esc(a[0]) + '</span><span class="app-desc">' + esc(a[2]) + '</span></span></button>';
  }
  function inject() {
    var panes = document.querySelectorAll("#viewport .pane.active .page");
    if (!panes.length) return;
    var page = panes[panes.length - 1];
    var head = page.querySelector(".cp-head h1");
    var title = head ? (head.textContent || "").trim() : "";
    if (title === "Settings") {
      var hd = page.querySelector(".cp-head");
      if (hd && !page.querySelector("[data-fx-dev]")) {
        var sec = document.createElement("div");
        sec.setAttribute("data-fx-dev", "1");
        sec.innerHTML = '<div class="cp-sub">Developer</div><div class="card"><div class="row"><div class="rtext"><div class="rname">Developer mode</div><div class="rdesc">Show extra tools, such as Load unpacked on the Extensions page.</div></div><input type="checkbox" class="pf-switch" data-fx-devmode' + (devMode() ? " checked" : "") + '></div></div>';
        hd.insertAdjacentElement("afterend", sec);
        sec.querySelector("input").addEventListener("change", function (e) { setDevMode(e.target.checked); });
      }
      return;
    }
    if (title === "Extensions" && !page.querySelector(".app-grid")) {
      var lab = page.querySelector("label.btn.primary");
      if (lab) lab.style.display = devMode() ? "" : "none";
      return;
    }
    var grid = page.querySelector(".app-grid");
    if (!head || !grid) return;
    var key = title;
    if (grid.getAttribute("data-fx") === key) return;
    grid.setAttribute("data-fx", key);
    if (title === "Apps") {
      grid.innerHTML = APPS.map(card).join("");
    } else if (title === "Games") {
      gsInit(grid);
    }
  }
  document.addEventListener("click", function (ev) {
    var c = ev.target && ev.target.closest ? ev.target.closest("[data-url]") : null;
    if (!c) return;
    var u = c.getAttribute("data-url") || "";
    if (u.indexOf("syndicate://") === 0) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      var bar = document.getElementById("urlbar");
      if (!bar) return;
      bar.value = u;
      bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      return;
    }
    var h = host(u);
    if (OFFHOST.indexOf(h) < 0) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    window.open(location.origin + new URL(u).pathname, "_blank", "noopener");
  }, true);
  var timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(inject, 60); }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  setInterval(inject, 900);

  // ---- Profile picker (startup page) -------------------------------------
  function goNewTab() {
    var u = document.getElementById("urlbar");
    u.value = "syndicate://newtab/";
    u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }
  function pickerStartup() { try { return localStorage.getItem("syndicate.pickerStartup") !== "0"; } catch (e) { return true; } }
  function setPickerStartup(on) { try { localStorage.setItem("syndicate.pickerStartup", on ? "1" : "0"); } catch (e) {} }
  var PF_PLUS = '<svg class="pf-plus-ic" viewBox="0 0 74 74" aria-hidden="true"><circle class="pf-plus-bg" cx="37" cy="37" r="37"/><path class="pf-plus-fg" d="M37 46.435a1.572 1.572 0 0 1-1.573-1.573v-6.29h-6.29a1.572 1.572 0 1 1 0-3.145h6.29v-6.29a1.572 1.572 0 1 1 3.145 0v6.29h6.29a1.572 1.572 0 1 1 0 3.145h-6.29v6.29A1.572 1.572 0 0 1 37 46.435Z"/></svg>';
  var PF_GUEST = '<svg class="pf-guest-ic" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4.5 14.395a8.054 8.054 0 0 1 2.582-1.426 9.454 9.454 0 0 1 5.836-.012 7.729 7.729 0 0 1 2.582 1.438V4.5h-11Zm7.625-3.774A2.91 2.91 0 0 0 13 8.496c0-.832-.293-1.539-.879-2.121A2.91 2.91 0 0 0 9.996 5.5c-.832 0-1.539.293-2.121.879A2.91 2.91 0 0 0 7 8.504c0 .832.293 1.539.879 2.121a2.91 2.91 0 0 0 2.125.875c.832 0 1.539-.293 2.121-.879ZM4.5 17c-.414 0-.766-.148-1.059-.441A1.443 1.443 0 0 1 3 15.5v-11c0-.414.148-.766.441-1.059A1.443 1.443 0 0 1 4.5 3h11c.414 0 .766.148 1.059.441.293.293.441.645.441 1.059v11c0 .414-.148.766-.441 1.059A1.443 1.443 0 0 1 15.5 17Zm1.02-1.5h8.96a7.261 7.261 0 0 0-2.105-1.113A7.38 7.38 0 0 0 10 14c-.82 0-1.61.129-2.363.387A7.584 7.584 0 0 0 5.52 15.5Zm3.418-5.938A1.442 1.442 0 0 1 8.5 8.5c0-.418.145-.77.438-1.063A1.442 1.442 0 0 1 10 7c.418 0 .77.145 1.063.438.292.292.437.644.437 1.062 0 .418-.145.77-.438 1.063A1.442 1.442 0 0 1 10 10c-.418 0-.77-.145-1.063-.438ZM10 8.5Z"/></svg>';
  function mountProfiles(el) {
    var list = getProfiles();
    var startup = pickerStartup();
    el.innerHTML = '<div class="pf-app">' +
      '<div class="pf-main"><div class="pf-center">' +
        '<div class="pf-head"><span class="pf-logo" role="img" aria-label="Chrome"></span>' +
          '<h1 class="pf-title">Who&#39;s using Syndicate?</h1>' +
          '<p class="pf-sub">Use different profiles in Syndicate to separate work and personal browsing, or for different people who use this device.</p></div>' +
        '<div class="pf-grid">' + list.map(function (p, i) {
          return '<button class="pf-card" data-pf-pick="' + i + '" title="' + esc(p.name) + '"><span class="pf-avatar" role="img" aria-label="Chrome logo"></span><span class="pf-name">' + esc(p.name) + '</span></button>';
        }).join("") +
        '<button class="pf-add" data-pf-add aria-label="Add profile"><span class="pf-add-label">Add</span>' + PF_PLUS + '</button></div>' +
      '</div></div>' +
      '<div class="pf-footer"><button class="pf-guest" data-pf-guest>' + PF_GUEST + 'Guest mode</button>' +
        (list.length >= 2 ? '<label class="pf-startup"><span>Show on startup</span><input type="checkbox" data-pf-startup' + (startup ? " checked" : "") + '></label>' : '') +
      '</div></div>';
    el.querySelectorAll("[data-pf-pick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = getProfiles()[Number(b.getAttribute("data-pf-pick"))];
        if (!p) return;
        try { localStorage.setItem("syndicate.profileName", p.name); sessionStorage.setItem("syndicate.started", "1"); } catch (e) {}
        goNewTab();
      });
    });
    el.querySelector("[data-pf-add]").addEventListener("click", function () {
      var name = window.prompt("Profile name");
      if (!name || !name.trim()) return;
      var list2 = getProfiles();
      list2.push({ id: "p" + Date.now(), name: name.trim().slice(0, 40) });
      saveProfiles(list2);
      mountProfiles(el);
    });
    el.querySelector("[data-pf-guest]").addEventListener("click", function () {
      try { localStorage.removeItem("syndicate.profileName"); sessionStorage.setItem("syndicate.started", "1"); } catch (e) {}
      goNewTab();
    });
    var s = el.querySelector("[data-pf-startup]");
    if (s) s.addEventListener("change", function () { setPickerStartup(s.checked); });
  }
  function profilesPage() {
    var panes = document.querySelectorAll("#viewport .pane.active .page");
    if (!panes.length) return;
    var page = panes[panes.length - 1];
    var bar = document.getElementById("urlbar");
    var url = bar ? (bar.value || "").trim() : "";
    if (url !== "syndicate://profiles" && url !== "syndicate://profiles/") return;
    if (page.classList.contains("pf-page")) return;
    page.className = "page pf-page";
    page.innerHTML = "";
    mountProfiles(page);
  }
  function startAtProfiles() {
    try {
      if (sessionStorage.getItem("syndicate.started")) return;
      if (!pickerStartup()) { sessionStorage.setItem("syndicate.started", "1"); return; }
      var ntp = document.querySelector("#viewport .pane.active .ntp");
      if (!ntp) return;
      var u = document.getElementById("urlbar");
      if (!u || u.value.indexOf("syndicate://newtab") !== 0) return;
      sessionStorage.setItem("syndicate.started", "1");
      u.value = "syndicate://profiles";
      u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    } catch (e) {}
  }
  setInterval(function () { profilesPage(); startAtProfiles(); }, 600);
  setTimeout(function () { startAtProfiles(); }, 150);
})();
