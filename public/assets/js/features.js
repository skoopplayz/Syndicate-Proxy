// Syndicate extras: apps grid, GM Shelf games catalog, Ottaplay cloud gaming,
// AI page at syndicate://ai, Developer mode and the startup profiles page.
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
  var GS_SOURCES = [["all", "All"], ["truffled", "Truffled"], ["ugs", "UGS"], ["seraph", "Seraph"], ["ckv", "CKV"], ["cloud", "Cloud gaming"]];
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
        gEl.innerHTML = GAME_SOURCES[2][1].map(card).join("");
        cEl.textContent = GAME_SOURCES[2][1].length + " cloud services";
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
    ["Play instantly", [
      ["2048", "https://play2048.co/", "Join the tiles and reach 2048."],
      ["Minesweeper", "https://minesweeper.online/", "Classic puzzle."],
      ["Chess", "https://www.chess.com/play/online", "Play people or bots."],
      ["Sudoku", "https://sudoku.com/", "Number puzzle."],
      ["Wordle", "https://www.nytimes.com/games/wordle/index.html", "Word of the day."],
      ["Agar.io", "https://agar.io/", "Grow and eat cells."],
      ["Slither.io", "https://slither.io/", "Multiplayer snake."],
      ["Krunker", "https://krunker.io/", "Fast browser shooter."],
      ["Skribbl.io", "https://skribbl.io/", "Draw and guess."],
    ]],
    ["Game sites", [
      ["CrazyGames", "https://www.crazygames.com/", "Large free game library."],
      ["Poki", "https://poki.com/", "Instant games."],
      ["Y8", "https://www.y8.com/", "Classic web games."],
      ["now.gg", "https://now.gg/", "Cloud mobile games."],
      ["Poki Classics", "https://poki.com/en/classics", "Retro favourites."],
    ]],
    ["Cloud gaming", [
      ["Ottaplay (Kyro Cloud)", "https://syndicate-proxy.onrender.com/kyro/launcher.html", "Stream games through Kyro Cloud."],
      ["Ottaplay (Stratus)", "https://syndicate-proxy.onrender.com/stratus.html", "RaccoonGame sessions through Stratus."],
      ["Xbox Cloud Gaming", "https://www.xbox.com/play", "Xbox games on any screen."],
      ["GeForce NOW", "https://play.geforcenow.com/", "Stream your PC games."],
      ["Amazon Luna", "https://luna.amazon.com/", "Cloud games from Amazon."],
      ["Boosteroid", "https://cloud.boosteroid.com/", "Cloud gaming library."],
    ]],
  ];
  function icon() { return '<svg class="ic ai-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" fill="currentColor"/><path d="M19 14l.9 2.1L22 17l-2.2.9L19 20l-.9-2.1L16 17l2.1-.9z" fill="currentColor" opacity=".85"/></svg>'; }
  function devMode() { try { return localStorage.getItem("syndicate.devMode") === "1"; } catch (e) { return false; } }
  function setDevMode(on) { try { localStorage.setItem("syndicate.devMode", on ? "1" : "0"); } catch (e) {} }
  function getProfiles() { try { var p = JSON.parse(localStorage.getItem("syndicate.profiles") || "[]"); if (Array.isArray(p) && p.length) return p; } catch (e) {} return [{ id: "p1", name: "Person 1", color: "#1a73e8" }]; }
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
  function card(a) {
    return '<button class="app-card" data-url="' + esc(a[1]) + '"><span class="favicon">' + fav(a[1]) + '</span><span class="app-text"><span class="app-name">' + esc(a[0]) + '</span><span class="app-desc">' + esc(a[2]) + '</span></span></button>';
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

  // ---- AI page: syndicate://ai (no sidebar) -------------------------------
  var aiHistory = [];
  function askAI(text, box) {
    var urlbar = document.getElementById("urlbar");
    var context = urlbar && urlbar.value ? " (Current page: " + urlbar.value + ")" : "";
    aiHistory.push({ role: "user", content: text + context });
    var pending = addMsg(box, "ai", "Thinking…");
    pending.classList.add("ai-busy");
    fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: aiHistory }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        pending.classList.remove("ai-busy");
        if (!res.ok) throw new Error(res.j.error || "AI request failed");
        pending.textContent = res.j.reply;
        aiHistory.push({ role: "assistant", content: res.j.reply });
        box.scrollTop = box.scrollHeight;
      })
      .catch(function (err) {
        pending.classList.remove("ai-busy");
        pending.textContent = "AI error: " + (err && err.message ? err.message : err);
        pending.classList.add("ai-err");
      });
  }
  function addMsg(box, kind, text) {
    var d = document.createElement("div");
    d.className = "ai-msg ai-" + kind;
    d.textContent = text;
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
    return d;
  }
  function mountAI(el) {
    el.innerHTML = '<div class="ai-wrap"><div class="ai-top">' + icon() + '<span>Syndicate AI</span><button class="ai-ic ai-new" title="New chat" aria-label="New chat"><svg class="ic"><use href="#i-add"/></svg></button></div>' +
      '<div class="ai-chips"><button class="ai-chip" data-prompt="Summarize the page I am on.">Summarize this page</button><button class="ai-chip" data-prompt="What can I do on this website?">Explain this site</button><button class="ai-chip" data-prompt="Write a short, friendly message.">Draft a message</button></div>' +
      '<div class="ai-msgs" id="ai-msgs"><div class="ai-hint"><b>How can I help?</b><span>Ask a question. The AI can read your current page address.</span></div></div>' +
      '<form class="ai-form" id="ai-form"><input id="ai-input" type="text" placeholder="Ask Syndicate AI" autocomplete="off" aria-label="Ask AI"><button class="ai-send" type="submit" aria-label="Send"><svg class="ic" viewBox="0 0 24 24"><path d="M4 20l16-8L4 4v6l10 2-10 2z" fill="currentColor"/></svg></button></form></div>';
    var box = el.querySelector(".ai-msgs");
    var form = el.querySelector(".ai-form");
    var input = el.querySelector("#ai-input");
    el.querySelector(".ai-new").addEventListener("click", function () {
      aiHistory = [];
      box.innerHTML = '<div class="ai-hint"><b>How can I help?</b><span>Ask a question. The AI can read your current page address.</span></div>';
    });
    el.querySelectorAll(".ai-chip").forEach(function (chip) {
      chip.addEventListener("click", function () { input.value = chip.getAttribute("data-prompt") || ""; form.requestSubmit(); });
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      input.value = "";
      var hint = box.querySelector(".ai-hint"); if (hint) hint.remove();
      addMsg(box, "user", text);
      askAI(text, box);
    });
    setTimeout(function () { input.focus(); }, 30);
  }
  function aiPage() {
    var panes = document.querySelectorAll("#viewport .pane.active .page");
    if (!panes.length) return;
    var page = panes[panes.length - 1];
    var bar = document.getElementById("urlbar");
    var url = bar ? (bar.value || "").trim() : "";
    var isAi = url === "syndicate://ai" || url === "syndicate://ai/";
    if (!isAi) return;
    if (page.classList.contains("ai-page")) return;
    page.className = "page ai-page";
    page.innerHTML = "";
    mountAI(page);
  }
  function addAiShortcut() {
    var ntp = document.querySelector("#viewport .pane.active .ntp .ntp-shortcuts");
    if (!ntp || ntp.querySelector("[data-ai-shortcut]")) return;
    var b = document.createElement("button");
    b.className = "shortcut"; b.setAttribute("data-ai-shortcut", "1");
    b.innerHTML = '<span class="sc-ic">' + icon() + '</span>AI';
    b.addEventListener("click", function () {
      var u = document.getElementById("urlbar");
      u.value = "syndicate://ai";
      u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    ntp.appendChild(b);
  }

  // ---- Profile picker (startup page) -------------------------------------
  function goNewTab() {
    var u = document.getElementById("urlbar");
    u.value = "syndicate://newtab/";
    u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }
  function mountProfiles(el) {
    var list = getProfiles();
    var cur = activeProfile();
    el.innerHTML = '<div class="pf-wrap"><div class="pf-brand"><span class="mark"><i></i></span>Syndicate</div><h1>Who&#39;s using Syndicate?</h1>' +
      '<div class="pf-grid">' + list.map(function (p, i) {
        var initial = (p.name || "?").trim().charAt(0).toUpperCase() || "?";
        return '<button class="pf-card' + (cur && cur === p.name ? " on" : "") + '" data-pf-pick="' + i + '"><span class="pf-avatar" style="background:' + esc(p.color || "#1a73e8") + '">' + esc(initial) + '</span><span class="pf-name">' + esc(p.name) + '</span>' + (cur && cur === p.name ? '<span class="pf-cur">Current</span>' : '') + '</button>';
      }).join("") + '<button class="pf-card pf-add" data-pf-add><span class="pf-avatar pf-plus">+</span><span class="pf-name">Add profile</span></button></div>' +
      '<div class="pf-foot"><button class="btn plain" data-pf-guest>Browse as guest</button></div></div>';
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
      var colors = ["#1a73e8", "#d93025", "#188038", "#f29900", "#9334e6", "#12b5cb"];
      list2.push({ id: "p" + Date.now(), name: name.trim().slice(0, 40), color: colors[list2.length % colors.length] });
      saveProfiles(list2);
      mountProfiles(el);
    });
    el.querySelector("[data-pf-guest]").addEventListener("click", function () {
      try { localStorage.removeItem("syndicate.profileName"); sessionStorage.setItem("syndicate.started", "1"); } catch (e) {}
      goNewTab();
    });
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
      var ntp = document.querySelector("#viewport .pane.active .ntp");
      if (!ntp) return;
      var u = document.getElementById("urlbar");
      if (!u || u.value.indexOf("syndicate://newtab") !== 0) return;
      sessionStorage.setItem("syndicate.started", "1");
      u.value = "syndicate://profiles";
      u.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    } catch (e) {}
  }
  setInterval(function () { aiPage(); addAiShortcut(); profilesPage(); startAtProfiles(); }, 600);
  setTimeout(function () { startAtProfiles(); }, 150);
})();
