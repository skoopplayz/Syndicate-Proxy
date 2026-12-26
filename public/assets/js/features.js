// Syndicate extras: Interstellar-style apps, gaming sources, Ottaplay cloud
// gaming, and the AI page at syndicate://ai. Runs beside app.js and upgrades pages in place.
(function () {
  try { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/css/aipage.css"; document.head.appendChild(l); } catch (e) {}
  var APPS = [
    ["Discord", "https://discord.com/app", "Chat and voice for communities."],
    ["Spotify", "https://open.spotify.com/", "Music and podcasts."],
    ["now.gg", "https://now.gg/", "Play mobile games in the cloud."],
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
    ["Gmail", "https://mail.google.com/", "Email in the browser."],
    ["Google Drive", "https://drive.google.com/", "Files in the cloud."],
    ["SoundCloud", "https://soundcloud.com/", "Music and audio."],
    ["Netflix", "https://www.netflix.com/", "Films and series."],
    ["Roblox", "https://www.roblox.com/", "Games and worlds."],
    ["Notion", "https://www.notion.so/", "Notes and planning."],
    ["Excalidraw", "https://excalidraw.com/", "Hand-drawn whiteboard."],
    ["Photopea", "https://www.photopea.com/", "Image editor."],
    ["Figma", "https://www.figma.com/", "Design and prototype."],
  ];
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
  function icon() { return '<svg class="ic ai-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" fill="currentColor"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z" fill="currentColor" opacity=".85"/></svg>'; }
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
    var grid = page.querySelector(".app-grid");
    if (!head || !grid) return;
    var title = (head.textContent || "").trim();
    var key = title;
    if (grid.getAttribute("data-fx") === key) return;
    grid.setAttribute("data-fx", key);
    if (title === "Apps") {
      grid.innerHTML = APPS.map(card).join("");
    } else if (title === "Games") {
      grid.innerHTML = '<div class="games-tabs">' + GAME_SOURCES.map(function (g, i) {
        return '<button class="games-tab' + (i === 0 ? " on" : "") + '" data-gtab="' + i + '">' + esc(g[0]) + '</button>';
      }).join("") + '</div>' + GAME_SOURCES.map(function (g, i) {
        return '<div class="game-group" data-gsrc="' + i + '"' + (i === 0 ? "" : " hidden") + '>' + g[1].map(card).join("") + '</div>';
      }).join("");
      grid.addEventListener("click", function (ev) {
        var t = ev.target.closest ? ev.target.closest("[data-gtab]") : null;
        if (!t) return;
        ev.stopPropagation();
        var n = t.getAttribute("data-gtab");
        grid.querySelectorAll("[data-gtab]").forEach(function (b) { b.classList.toggle("on", b === t); });
        grid.querySelectorAll(".game-group").forEach(function (g) { g.hidden = g.getAttribute("data-gsrc") !== n; });
      }, true);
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
    window.open(location.origin + (window.location.hostname === h ? new URL(u).pathname : new URL(u).pathname), "_blank", "noopener");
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
  setInterval(function () { aiPage(); addAiShortcut(); }, 600);
})();
