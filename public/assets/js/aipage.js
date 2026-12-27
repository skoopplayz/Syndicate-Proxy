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
      '</div>' +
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
    el.querySelector(".ai-new").addEventListener("click", function () {
      if (busy) return;
      history = [];
      el.querySelector(".zai-main").classList.remove("chatting");
      home.innerHTML = welcomeHtml();
      scroll.innerHTML = "";
      input.value = ""; autoGrow(); input.focus();
    });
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
