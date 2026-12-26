// Syndicate extras: Interstellar-style apps, gaming sources, Ottaplay cloud
// gaming, and the AI sidebar. Runs beside app.js and upgrades the pages in place.
(function () {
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
      ["Ottaplay", "https://ottaplay.com/", "Cloud gaming with Ottaplay."],
      ["Xbox Cloud Gaming", "https://www.xbox.com/play", "Xbox games on any screen."],
      ["GeForce NOW", "https://play.geforcenow.com/", "Stream your PC games."],
      ["Amazon Luna", "https://luna.amazon.com/", "Cloud games from Amazon."],
      ["Boosteroid", "https://cloud.boosteroid.com/", "Cloud gaming library."],
    ]],
  ];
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
      grid.innerHTML = GAME_SOURCES.map(function (g) {
        return '<div class="app-src">' + esc(g[0]) + '</div>' + g[1].map(card).join("");
      }).join("");
    }
  }
  var timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(inject, 60); }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  setInterval(inject, 900);

  var history = [];
  function icon() {
    return '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2l1.9 5.6L19.5 9l-5.6 1.9L12 16.5l-1.9-5.6L4.5 9l5.6-1.4L12 2zm6 12l1 2.6 2.6 1-2.6 1L18 21l-1-2.4-2.6-1 2.6-1L18 14z" fill="currentColor"/></svg>';
  }
  function build() {
    if (document.getElementById("ai-panel")) return;
    var bar = document.getElementById("toolbar");
    if (!bar) return;
    var btn = document.createElement("button");
    btn.id = "btn-ai"; btn.className = "tb"; btn.title = "AI sidebar";
    btn.setAttribute("aria-label", "AI sidebar");
    btn.innerHTML = icon();
    var ref = document.getElementById("btn-ext");
    bar.insertBefore(btn, ref || null);
    var panel = document.createElement("aside");
    panel.id = "ai-panel"; panel.hidden = true;
    panel.innerHTML = '<div class="ai-head"><span class="ai-logo">' + icon() + '</span><span class="ai-title">Syndicate AI</span>' +
      '<button class="ai-ic ai-new" title="New chat" aria-label="New chat"><svg class="ic"><use href="#i-add"/></svg></button>' +
      '<button class="ai-ic ai-close" title="Close" aria-label="Close"><svg class="ic"><use href="#i-close"/></svg></button></div>' +
      '<div class="ai-chips"><button class="ai-chip" data-prompt="Summarize the page I am on.">Summarize this page</button><button class="ai-chip" data-prompt="What can I do on this website?">Explain this site</button><button class="ai-chip" data-prompt="Write a short, friendly message.">Draft a message</button></div>' +
      '<div class="ai-msgs" id="ai-msgs"><div class="ai-hint"><b>How can I help?</b><span>Ask a question. The AI can read your current page address.</span></div></div>' +
      '<form class="ai-form" id="ai-form"><input id="ai-input" type="text" placeholder="Ask Syndicate AI" autocomplete="off" aria-label="Ask AI"><button class="ai-send" type="submit" aria-label="Send"><svg class="ic" viewBox="0 0 24 24"><path d="M4 20l16-8L4 4v6l10 2-10 2z" fill="currentColor"/></svg></button></form>';
    var frame = document.getElementById("frame") || document.body;
    frame.appendChild(panel);
    function toggle(force) {
      var open = typeof force === "boolean" ? force : panel.hidden;
      panel.hidden = !open;
      document.body.classList.toggle("ai-open", open);
      if (open) setTimeout(function () { document.getElementById("ai-input").focus(); }, 50);
    }
    btn.addEventListener("click", function () { toggle(); });
    panel.querySelector(".ai-close").addEventListener("click", function () { toggle(false); });
    panel.querySelector(".ai-new").addEventListener("click", function () {
      history = [];
      document.getElementById("ai-msgs").innerHTML = '<div class="ai-hint"><b>How can I help?</b><span>Ask a question. The AI can read your current page address.</span></div>';
    });
    panel.querySelectorAll(".ai-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var inp = document.getElementById("ai-input");
        inp.value = chip.getAttribute("data-prompt") || "";
        document.getElementById("ai-form").requestSubmit();
      });
    });
    document.getElementById("ai-form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var input = document.getElementById("ai-input");
      var text = input.value.trim();
      if (!text) return;
      input.value = "";
      var msgs = document.getElementById("ai-msgs");
      var hint = msgs.querySelector(".ai-hint"); if (hint) hint.remove();
      addMsg("user", text);
      var urlbar = document.getElementById("urlbar");
      var context = urlbar && urlbar.value ? " (Current page: " + urlbar.value + ")" : "";
      history.push({ role: "user", content: text + context });
      var pending = addMsg("ai", "Thinking…");
      pending.classList.add("ai-busy");
      fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          pending.classList.remove("ai-busy");
          if (!res.ok) throw new Error(res.j.error || "AI request failed");
          pending.textContent = res.j.reply;
          history.push({ role: "assistant", content: res.j.reply });
          msgs.scrollTop = msgs.scrollHeight;
        })
        .catch(function (err) {
          pending.classList.remove("ai-busy");
          pending.textContent = "AI error: " + (err && err.message ? err.message : err);
          pending.classList.add("ai-err");
        });
    });
    function addMsg(kind, text) {
      var box = document.getElementById("ai-msgs");
      var d = document.createElement("div");
      d.className = "ai-msg ai-" + kind;
      d.textContent = text;
      box.appendChild(d);
      box.scrollTop = box.scrollHeight;
      return d;
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) toggle(false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
  var bt = setInterval(function () { if (document.getElementById("btn-ai")) clearInterval(bt); else build(); }, 400);
})();
