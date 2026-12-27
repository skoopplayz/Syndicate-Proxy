// Syndicate AI page at syndicate://ai (Zodiac AI layout). Uses the Goose AI
// backend (DuckDuckGo AI chat). The browser solves the duck.ai VQD challenge
// and sends it with each message.
(function () {
  var MODELS = [
    ["gpt-6-luna", "GPT-6 Luna", "OpenAI"],
    ["claude-haiku-5-5", "Claude Haiku 5.5", "Anthropic"],
    ["mistral-small-2603", "Mistral Small", "Mistral AI"],
    ["gpt-5.4-mini", "GPT 5.4 Mini", "OpenAI"],
    ["tinfoil/gemma4-31b", "Gemma 4 31B", "Google"],
    ["tinfoil/gpt-oss-120b", "GPT OSS 120B", "Tinfoil"],
  ];
  var SPARK = '<svg class="ic ai-spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" fill="currentColor"/><path d="M19 14l.9 2.1L22 17l-2.2.9L19 20l-.9-2.1L16 17l2.1-.9z" fill="currentColor" opacity=".85"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l16-8L4 4v6l10 2-10 2z" fill="currentColor"/></svg>';
  var PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/></svg>';
  var CHEV = '<svg class="zai-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5L6 7.5L9 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" fill="currentColor"/></svg>';
  var CHATS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM7 9h10v2H7V9zm6 5H7v-2h6v2zm4-6H7V6h10v2z" fill="currentColor"/></svg>';
  var XIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor"/></svg>';
  var TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/></svg>';
  var CHATS_KEY = "syndicate.ai.chats";
  function loadChats() { try { var v = JSON.parse(localStorage.getItem(CHATS_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function saveChats(list) { try { localStorage.setItem(CHATS_KEY, JSON.stringify((list || []).slice(0, 80))); } catch (e) {} }
  function whenText(t) {
    var d = new Date(t || Date.now()), now = new Date(), ms = now - d;
    if (ms < 60000) return "Just now";
    if (ms < 3600000) return Math.floor(ms / 60000) + " min ago";
    if (ms < 86400000) return Math.floor(ms / 3600000) + " h ago";
    if (ms < 7 * 86400000) return Math.floor(ms / 86400000) + " d ago";
    return d.toLocaleDateString();
  }
  var stored = "";
  try { stored = localStorage.getItem("syndicate.ai.model") || ""; } catch (e) {}
  var model = MODELS.some(function (m) { return m[0] === stored; }) ? stored : MODELS[0][0];
  function modelInfo(id) { for (var i = 0; i < MODELS.length; i++) if (MODELS[i][0] === id) return MODELS[i]; return MODELS[0]; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function inlineMd(s) {
    return s.replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  }
  function renderMd(src) {
    var text = String(src || "");
    var out = "";
    var parts = text.split(/```/);
    for (var i = 0; i < parts.length; i++) {
      if (i % 2 === 1) {
        var code = parts[i].replace(/^[a-zA-Z0-9_+-]*\n/, "");
        out += '<pre class="ai-code"><code>' + esc(code.replace(/\n$/, "")) + "</code></pre>";
        continue;
      }
      var lines = esc(parts[i]).split("\n");
      var buf = [], list = null, listType = "";
      function flush() {
        if (buf.length) { out += '<p class="ai-p">' + buf.map(inlineMd).join("<br>") + "</p>"; buf = []; }
        if (list) { out += "<" + listType + ' class="ai-list">' + list.map(function (li) { return "<li>" + inlineMd(li) + "</li>"; }).join("") + "</" + listType + ">"; list = null; }
      }
      for (var j = 0; j < lines.length; j++) {
        var line = lines[j];
        var ul = line.match(/^\s*[-*•]\s+(.*)$/);
        var ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
        var hd = line.match(/^\s*#{1,4}\s+(.*)$/);
        if (ul || ol) {
          if (buf.length) flush();
          var type = ul ? "ul" : "ol";
          if (list && listType !== type) flush();
          if (!list) { list = []; listType = type; }
          list.push((ul || ol)[1]);
        } else if (hd) {
          flush();
          out += '<p class="ai-h">' + inlineMd(hd[1]) + "</p>";
        } else if (!line.trim()) {
          flush();
        } else {
          if (list) flush();
          buf.push(line);
        }
      }
      flush();
    }
    return out || "";
  }
  function sha256B64(input) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)).then(function (buf) {
      var u = new Uint8Array(buf), s = "";
      for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
      return btoa(s);
    });
  }
  function solveChallenge(challengeB64, feVersion, ua) {
    var js = atob(challengeB64);
    return new Promise(function (resolve, reject) {
      var fn;
      try { fn = new Function("return (async () => { const __r = await (" + js + "); return __r; })()"); }
      catch (e) { reject(e); return; }
      Promise.resolve().then(fn).then(function (r) {
        r.client_hashes[0] = ua;
        return Promise.all(r.client_hashes.map(function (h) { return sha256B64(h); })).then(function (hashes) {
          r.client_hashes = hashes;
          r.meta.origin = "https://duck.ai";
          r.meta.stack = feVersion;
          r.meta.duration = 5 + Math.floor(Math.random() * 35);
          resolve(btoa(JSON.stringify(r)));
        });
      }).catch(reject);
    });
  }
  function getVqd() {
    return fetch("/api/ai/vqd").then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
      if (!res.ok) throw new Error(res.j.error || "Could not start the AI");
      return solveChallenge(res.j.challengeB64, res.j.feVersion, res.j.ua);
    });
  }
  function welcomeHtml() {
    return '<div class="zai-hello"><h2>How can I help you today?</h2></div>';
  }
  function buildShell(el) {
    el.className = "page ai-page";
    el.innerHTML = '<div class="zai-main ai-shell">' +
      '<div class="zai-top">' +
        '<button class="zai-ib ai-new" type="button" title="New chat" aria-label="New chat">' + PLUS + '</button>' +
        '<span class="zai-brand"><span class="ai-mark">' + SPARK + '</span>Syndicate AI</span>' +
        '<span class="zai-grow"></span>' +
        '<button class="zai-tab ai-chats" type="button" title="Chats" aria-label="Chats" aria-expanded="false">' + CHATS + '<span>Chats</span><span class="ai-chats-n" hidden></span></button>' +
      '</div>' +
      '<aside class="zai-chats" id="ai-chats-panel" hidden aria-label="Chats">' +
        '<div class="zai-chats-hd"><span>Chats</span><button class="zai-ib zai-chats-x" type="button" title="Close" aria-label="Close">' + XIC + '</button></div>' +
        '<div class="zai-chats-list" id="ai-chats-list"></div>' +
      '</aside>' +
      '<div class="zai-body">' +
        '<div class="zai-home">' + welcomeHtml() + '</div>' +
        '<div class="zai-scroll ai-scroll" id="ai-msgs"></div>' +
        '<div class="zai-composer ai-composer">' +
          '<form class="zai-box ai-form" id="ai-form">' +
            '<textarea id="ai-input" rows="1" placeholder="Ask Syndicate AI" autocomplete="off" aria-label="Ask AI"></textarea>' +
            '<div class="zai-box-row">' +
              '<button class="zai-ib zai-plus" type="button" title="Add files" aria-label="Add files">' + PLUS + '</button>' +
              '<span class="zai-grow"></span>' +
              '<div class="ai-model-wrap">' +
                '<button class="zai-model ai-model-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="ai-model-name">' + esc(modelInfo(model)[1]) + '</span>' + CHEV + '</button>' +
                '<div class="zai-model-menu ai-model-menu" role="listbox" hidden>' +
                  MODELS.map(function (m) { return '<button class="zai-model-item ai-model-item' + (m[0] === model ? " on" : "") + '" type="button" role="option" data-ai-model="' + esc(m[0]) + '"><span class="zai-mi-name">' + esc(m[1]) + '</span><span class="zai-mi-prov">' + esc(m[2]) + '</span></button>'; }).join("") +
                '</div>' +
              '</div>' +
              '<button class="zai-send ai-send" type="submit" title="Send" aria-label="Send">' + SEND + '</button>' +
            '</div>' +
          '</form>' +
          '<div class="zai-ideas">' +
            '<button type="button" class="zai-idea" data-idea="Summarize the page I am on">Summarize a page</button>' +
            '<button type="button" class="zai-idea" data-idea="Search the web for ">Search the web</button>' +
            '<button type="button" class="zai-idea" data-idea="Help me find ">Find something</button>' +
            '<button type="button" class="zai-idea" data-idea="Explain ">Explain something</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
    var scroll = el.querySelector("#ai-msgs");
    var home = el.querySelector(".zai-home");
    var form = el.querySelector("#ai-form");
    var input = el.querySelector("#ai-input");
    var sendBtn = el.querySelector(".ai-send");
    var modelBtn = el.querySelector(".ai-model-btn");
    var modelMenu = el.querySelector(".ai-model-menu");
    var history = [];
    var busy = false;
    var chatsPanel = el.querySelector("#ai-chats-panel");
    var chatsList = el.querySelector("#ai-chats-list");
    var chatsBtn = el.querySelector(".ai-chats");
    var chatId = null;
    function chatsArr() { return loadChats(); }
    function currentChat() { var a = chatsArr(); for (var i = 0; i < a.length; i++) if (a[i].id === chatId) return a[i]; return null; }
    function persist() { saveChats(chatsArr()); var n = chatsArr().length; var badge = chatsBtn.querySelector(".ai-chats-n"); if (badge) { badge.hidden = !n; badge.textContent = n > 99 ? "99+" : String(n); } }
    function newChat() {
      if (busy) return;
      chatId = null; history = [];
      el.querySelector(".zai-main").classList.remove("chatting");
      home.innerHTML = welcomeHtml();
      scroll.innerHTML = "";
      input.value = ""; autoGrow(); input.focus();
      closeChats();
    }
    function closeChats() { chatsPanel.hidden = true; chatsBtn.setAttribute("aria-expanded", "false"); }
    function toggleChats() { chatsPanel.hidden = !chatsPanel.hidden; chatsBtn.setAttribute("aria-expanded", String(!chatsPanel.hidden)); if (!chatsPanel.hidden) renderChats(); }
    function renderChats() {
      var a = chatsArr();
      persist();
      if (!a.length) { chatsList.innerHTML = '<div class="zai-chats-empty">No chats yet.<br>Start a chat and it will show here.</div>'; return; }
      chatsList.innerHTML = a.map(function (c) {
        var first = "";
        for (var i = 0; i < (c.messages || []).length; i++) if (c.messages[i].role === "user") { first = c.messages[i].content || ""; break; }
        return '<div class="zai-chat-row' + (c.id === chatId ? " on" : "") + '" data-chat="' + esc(c.id) + '">' +
          '<button type="button" class="zai-chat-open" title="' + esc(c.title || "Chat") + '"><span class="zai-chat-t">' + esc(c.title || "New chat") + '</span><span class="zai-chat-s">' + esc(first.slice(0, 60)) + '</span><span class="zai-chat-w">' + esc(whenText(c.when)) + '</span></button>' +
          '<button type="button" class="zai-chat-del" title="Delete chat" aria-label="Delete chat">' + TRASH + '</button></div>';
      }).join("");
    }
    function showBotReply(reply, isError) {
      var r = document.createElement("div"); r.className = "ai-row ai-row-ai";
      r.innerHTML = '<div class="ai-avatar">' + SPARK + '</div><div class="ai-bubble ai-bot"><div class="ai-md">' + (isError ? '<div class="ai-error">' + esc(reply) + '</div>' : renderMd(reply)) + '</div></div>';
      scroll.appendChild(r);
    }
    function openChat(id) {
      if (busy) return;
      var a = chatsArr(), c = null;
      for (var i = 0; i < a.length; i++) if (a[i].id === id) c = a[i];
      if (!c) return;
      chatId = c.id; history = [];
      scroll.innerHTML = "";
      el.querySelector(".zai-main").classList.add("chatting");
      home.innerHTML = "";
      (c.messages || []).forEach(function (m) {
        if (m.role === "user") { addUser(m.content); history.push({ role: "user", content: m.content }); }
        else { showBotReply(m.content, false); history.push({ role: "assistant", content: m.content }); }
      });
      closeChats(); scrollDown(true); input.focus();
    }
    chatsBtn.addEventListener("click", function (ev) { ev.stopPropagation(); toggleChats(); });
    el.querySelector(".zai-chats-x").addEventListener("click", closeChats);
    chatsList.addEventListener("click", function (ev) {
      var row = ev.target.closest ? ev.target.closest("[data-chat]") : null;
      if (!row) return;
      var id = row.getAttribute("data-chat");
      if (ev.target.closest(".zai-chat-del")) {
        ev.stopPropagation();
        saveChats(chatsArr().filter(function (c) { return c.id !== id; }));
        if (chatId === id) { chatId = null; }
        renderChats(); return;
      }
      openChat(id);
    });
    document.addEventListener("click", function (ev) { if (!chatsPanel.hidden && ev.target && ev.target.closest && !ev.target.closest(".zai-chats, .ai-chats")) closeChats(); });
    function nearBottom() { return scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 120; }
    function scrollDown(force) { if (force || nearBottom()) scroll.scrollTop = scroll.scrollHeight; }
    function startChat() {
      if (el.querySelector(".zai-main").classList.contains("chatting")) return;
      el.querySelector(".zai-main").classList.add("chatting");
      home.innerHTML = "";
    }
    function row(cls, html) { var d = document.createElement("div"); d.className = "ai-row " + cls; d.innerHTML = html; scroll.appendChild(d); scrollDown(true); return d; }
    function addUser(text) {
      startChat();
      var r = document.createElement("div"); r.className = "ai-row ai-row-user";
      var b = document.createElement("div"); b.className = "ai-bubble ai-user"; b.textContent = text;
      r.appendChild(b); scroll.appendChild(r); scrollDown(true);
    }
    function addBot() {
      startChat();
      var r = row("ai-row-ai", '<div class="ai-avatar">' + SPARK + '</div><div class="ai-bubble ai-bot"><div class="ai-typing"><i></i><i></i><i></i></div></div>');
      return r.querySelector(".ai-bot");
    }
    function setModel(id) {
      model = id;
      try { localStorage.setItem("syndicate.ai.model", id); } catch (e) {}
      modelBtn.querySelector(".ai-model-name").textContent = modelInfo(id)[1];
      modelMenu.querySelectorAll(".ai-model-item").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-ai-model") === id); });
      modelMenu.hidden = true; modelBtn.setAttribute("aria-expanded", "false");
    }
    function ask(text) {
      if (busy || !text) return;
      busy = true; sendBtn.disabled = true;
      addUser(text);
      var bar = document.getElementById("urlbar");
      var context = bar && bar.value && /^https?:\/\//i.test(bar.value) ? " (Current page: " + bar.value + ")" : "";
      history.push({ role: "user", content: text + context });
      if (!chatId) {
        chatId = "c" + Date.now() + Math.floor(Math.random() * 1000);
        var list0 = chatsArr();
        list0.unshift({ id: chatId, title: text.slice(0, 70), when: Date.now(), messages: [] });
        saveChats(list0); persist();
      }
      var thisChatId = chatId;
      var pushChat = function (m) { var a = chatsArr(); for (var i = 0; i < a.length; i++) if (a[i].id === thisChatId) { a[i].messages.push(m); a[i].when = Date.now(); saveChats(a); persist(); if (chatsPanel && !chatsPanel.hidden) renderChats(); return; } };
      pushChat({ role: "user", content: text });
      var bubble = addBot();
      function finish(reply, isError) {
        bubble.innerHTML = isError ? '<div class="ai-error">' + esc(reply) + '</div>' : '<div class="ai-md">' + renderMd(reply) + '</div>';
        if (!isError) {
          var actions = document.createElement("div"); actions.className = "ai-actions";
          var cp = document.createElement("button"); cp.type = "button"; cp.className = "ai-copy"; cp.title = "Copy answer"; cp.innerHTML = COPY + "Copy";
          cp.addEventListener("click", function () { try { navigator.clipboard.writeText(reply); cp.classList.add("done"); cp.lastChild.textContent = "Copied"; setTimeout(function () { cp.classList.remove("done"); cp.lastChild.textContent = "Copy"; }, 1400); } catch (e) {} });
          actions.appendChild(cp); bubble.appendChild(actions);
        }
        busy = false; sendBtn.disabled = false; scrollDown(); input.focus();
      }
      function send(vqd) {
        return fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history, model: model, vqdHash: vqd }) })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }).catch(function () { return { ok: false, status: r.status, j: {} }; }); });
      }
      getVqd().then(function (vqd) {
        return send(vqd).then(function (res) {
          if (res.status === 409) return getVqd().then(send);
          return res;
        });
      }).then(function (res) {
        if (!res.ok) throw new Error(res.j.error || "AI request failed");
        history.push({ role: "assistant", content: res.j.reply });
        pushChat({ role: "assistant", content: res.j.reply });
        finish(res.j.reply, false);
      }).catch(function (err) {
        if (history.length && history[history.length - 1].role === "user") history.pop();
        finish("Could not get an answer: " + (err && err.message ? err.message : err), true);
      });
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      input.value = ""; autoGrow();
      if (!chatsPanel.hidden) closeChats();
      ask(text);
    });
    function autoGrow() { input.style.height = "auto"; input.style.height = Math.min(200, Math.max(24, input.scrollHeight)) + "px"; }
    input.addEventListener("input", autoGrow);
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); form.requestSubmit(); } });
    modelBtn.addEventListener("click", function (ev) { ev.stopPropagation(); modelMenu.hidden = !modelMenu.hidden; modelBtn.setAttribute("aria-expanded", String(!modelMenu.hidden)); });
    modelMenu.addEventListener("click", function (ev) { var b = ev.target.closest ? ev.target.closest("[data-ai-model]") : null; if (!b) return; ev.stopPropagation(); setModel(b.getAttribute("data-ai-model")); input.focus(); });
    document.addEventListener("click", function (ev) { if (!modelMenu.hidden && ev.target && ev.target.closest && !ev.target.closest(".ai-model-wrap")) { modelMenu.hidden = true; modelBtn.setAttribute("aria-expanded", "false"); } });
    el.querySelector(".zai-ideas").addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-idea]") : null;
      if (!b) return;
      input.value = b.getAttribute("data-idea");
      autoGrow(); input.focus();
      try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
    });
    el.querySelector(".zai-plus").addEventListener("click", function () { input.focus(); });
    el.querySelector(".ai-new").addEventListener("click", newChat);
    renderChats();
    // A query handed over from the search bar ("AI Mode").
    var pending = "";
    try { pending = sessionStorage.getItem("syndicate.ai.query") || ""; sessionStorage.removeItem("syndicate.ai.query"); } catch (e) {}
    if (pending.trim()) { setTimeout(function () { ask(pending.trim()); }, 60); }
    else setTimeout(function () { input.focus(); }, 40);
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
    buildShell(page);
  }
  setInterval(aiPage, 400);
})();
