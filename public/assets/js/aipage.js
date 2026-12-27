// Syndicate AI page (syndicate://ai). Layout: .zai-main (top bar, greeting, composer, idea chips).
// Loaded by features.js. Talks to /api/ai.
(function () {
  "use strict";
  var MODELS = [
    { id: "fast", label: "Syndicate Fast", prov: "Quick answers" },
    { id: "smart", label: "Syndicate Smart", prov: "Better reasoning" }
  ];
  var ATTACH = [
    "application/pdf", "text/plain", "text/markdown", "text/csv", "application/json",
    "image/png", "image/jpeg", "image/webp", "image/gif"
  ];
  function model(id) { for (var i = 0; i < MODELS.length; i++) if (MODELS[i].id === id) return MODELS[i]; return MODELS[0]; }
  function loadModel() { try { return localStorage.getItem("syndicate.ai.model") || "fast"; } catch (e) { return "fast"; } }
  function saveModel(id) { try { localStorage.setItem("syndicate.ai.model", id); } catch (e) {} }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function inline(t) {
    return esc(t)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/^###\s+(.+)$/gm, "<h4 class=\"ai-h\">$1</h4>")
      .replace(/^##\s+(.+)$/gm, "<h4 class=\"ai-h\">$1</h4>")
      .replace(/^#\s+(.+)$/gm, "<h4 class=\"ai-h\">$1</h4>");
  }
  function md(src) {
    var lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
    var out = [], inCode = false, code = [], para = [], list = null;
    function flushPara() { if (para.length) { out.push('<p class="ai-p">' + inline(para.join("\n")) + "</p>"); para = []; } }
    function flushList() { if (list) { out.push("<ul class=\"ai-list\">" + list.map(function (li) { return "<li>" + inline(li) + "</li>"; }).join("") + "</ul>"); list = null; } }
    lines.forEach(function (ln) {
      if (/^```/.test(ln)) {
        if (!inCode) { flushPara(); flushList(); inCode = true; code = []; }
        else { out.push('<pre class="ai-code"><code>' + esc(code.join("\n")) + "</code></pre>"); inCode = false; code = []; }
        return;
      }
      if (inCode) { code.push(ln); return; }
      if (/^\s*$/.test(ln)) { flushPara(); flushList(); return; }
      var ol = /^\s*[-*]\s+(.+)$/.exec(ln);
      if (ol) { flushPara(); (list = list || []).push(ol[1]); return; }
      if (/^#{1,3}\s+/.test(ln)) { flushPara(); flushList(); out.push(inline(ln)); return; }
      flushList(); para.push(ln);
    });
    if (inCode) out.push('<pre class="ai-code"><code>' + esc(code.join("\n")) + "</code></pre>");
    flushPara(); flushList();
    return out.join("");
  }
  function attachUrl(b64, mime) { return "data:" + (mime || "application/octet-stream") + ";base64," + b64; }

  var AI_PAGE = '' +
    '<div class="zai-main" id="ai-app">' +
      '<div class="zai-top">' +
        '<button class="zai-ib ai-new" title="New chat" aria-label="New chat"><svg class="ic"><use href="#i-plus"/></svg></button>' +
        '<div class="zai-brand"><span class="ai-mark"></span>Zodiac AI</div>' +
      '</div>' +
      '<div class="zai-body">' +
        '<div class="zai-home"><div class="zai-hello"><h2>How can I help you today?</h2></div></div>' +
        '<div class="zai-scroll" id="ai-messages" aria-live="polite"></div>' +
      '</div>' +
      '<div class="zai-composer">' +
        '<div class="zai-box">' +
          '<textarea id="ai-input" rows="1" placeholder="Message Zodiac AI" aria-label="Message Zodiac AI"></textarea>' +
          '<div class="zai-box-row">' +
            '<button class="zai-ib zai-plus" id="ai-attach" title="Add file or image" aria-label="Add file or image"><svg class="ic"><use href="#i-plus"/></svg></button>' +
            '<span class="zai-grow"></span>' +
            '<div class="ai-model-wrap">' +
              '<button class="zai-model" id="ai-model-btn" aria-haspopup="listbox" aria-expanded="false" title="Change model"><span class="ai-model-name">Syndicate Fast</span><svg class="ic zai-chev"><use href="#i-chev"/></svg></button>' +
              '<div class="zai-model-menu" id="ai-model-menu" role="listbox" hidden></div>' +
            '</div>' +
            '<button class="zai-send" id="ai-send" title="Send" aria-label="Send"><svg class="ic"><use href="#i-send"/></svg></button>' +
          '</div>' +
        '</div>' +
        '<div class="zai-ideas">' +
          '<button class="zai-idea">Summarize a page</button>' +
          '<button class="zai-idea">Search the web</button>' +
          '<button class="zai-idea">Find something</button>' +
          '<button class="zai-idea">Explain something</button>' +
        '</div>' +
      '</div>' +
      '<input type="file" id="ai-file" hidden accept="' + ATTACH.join(",") + '">' +
    '</div>';

  function enhance(el) {
    if (el.querySelector(".zai-main")) return;
    el.innerHTML = AI_PAGE;
    el.classList.add("ai-page");

    var app = el.querySelector("#ai-app");
    var input = el.querySelector("#ai-input");
    var sendBtn = el.querySelector("#ai-send");
    var msgs = el.querySelector("#ai-messages");
    var modelBtn = el.querySelector("#ai-model-btn");
    var modelMenu = el.querySelector("#ai-model-menu");
    var modelName = el.querySelector(".ai-model-name");
    var fileInput = el.querySelector("#ai-file");
    var history = [];
    var pending = null;

    function curModel() { var m = model(loadModel()); modelName.textContent = m.label; return m; }
    function setModel(id) {
      saveModel(model(id).id);
      curModel();
      renderModelMenu();
      modelMenu.hidden = true;
      modelBtn.setAttribute("aria-expanded", "false");
      try { el.dispatchEvent(new CustomEvent("synd:ai-model", { bubbles: true })); } catch (e) {}
    }
    function renderModelMenu() {
      var cur = curModel().id;
      modelMenu.innerHTML = MODELS.map(function (m) {
        return '<button class="zai-model-item' + (m.id === cur ? " on" : "") + '" role="option" aria-selected="' + (m.id === cur) + '" data-model="' + m.id + '"><span class="zai-mi-name">' + esc(m.label) + '</span><span class="zai-mi-prov">' + esc(m.prov) + '</span></button>';
      }).join("");
    }
    modelBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = modelMenu.hidden;
      if (open) renderModelMenu();
      modelMenu.hidden = !open;
      modelBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    modelMenu.addEventListener("click", function (e) {
      var it = e.target.closest ? e.target.closest("[data-model]") : null;
      if (it) setModel(it.getAttribute("data-model"));
    });
    document.addEventListener("click", function (e) {
      if (modelMenu.hidden) return;
      if (!e.target.closest || !e.target.closest(".ai-model-wrap")) {
        modelMenu.hidden = true;
        modelBtn.setAttribute("aria-expanded", "false");
      }
    });
    curModel();

    function fit() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 200) + "px"; }
    function updateSend() { sendBtn.disabled = !(input.value || "").trim() && !pending; }
    input.addEventListener("input", function () { fit(); updateSend(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
    });
    sendBtn.addEventListener("click", send);

    function scrollEnd() { msgs.scrollTop = msgs.scrollHeight; }
    function addUser(text, urls) {
      var row = document.createElement("div");
      row.className = "ai-row ai-row-user";
      var b = document.createElement("div");
      b.className = "ai-bubble ai-user";
      b.textContent = text;
      if (urls && urls.length) {
        urls.forEach(function (u) {
          if (u.mime === "image/png" || u.mime === "image/jpeg" || u.mime === "image/webp" || u.mime === "image/gif") {
            var im = document.createElement("img");
            im.src = u.url;
            im.style.maxWidth = "180px";
            im.style.borderRadius = "8px";
            im.style.display = "block";
            im.style.marginTop = "6px";
            b.appendChild(im);
          }
        });
      }
      row.appendChild(b);
      msgs.appendChild(row);
      scrollEnd();
    }
    function addBot() {
      var row = document.createElement("div");
      row.className = "ai-row ai-row-bot";
      var av = document.createElement("span");
      av.className = "ai-avatar";
      var b = document.createElement("div");
      b.className = "ai-bubble ai-bot ai-md";
      b.innerHTML = '<span class="ai-typing"><i></i><i></i><i></i></span>';
      row.appendChild(av);
      row.appendChild(b);
      msgs.appendChild(row);
      scrollEnd();
      return b;
    }
    function addCopy(bubble, reply) {
      var act = document.createElement("div");
      act.className = "ai-actions";
      var cb = document.createElement("button");
      cb.type = "button";
      cb.className = "ai-copy";
      cb.innerHTML = '<svg class="ic"><use href="#i-copy"/></svg><span>Copy</span>';
      cb.addEventListener("click", function () {
        try {
          if (navigator.clipboard) navigator.clipboard.writeText(reply);
        } catch (e) {}
        cb.classList.add("done");
        cb.querySelector("span").textContent = "Copied";
        setTimeout(function () { cb.classList.remove("done"); cb.querySelector("span").textContent = "Copy"; }, 1500);
      });
      act.appendChild(cb);
      bubble.appendChild(act);
    }
    function finish(bubble, reply, meta) {
      app.classList.add("chatting");
      bubble.innerHTML = md(reply);
      if (meta && meta.error) {
        var er = document.createElement("div");
        er.className = "ai-error";
        er.textContent = meta.error;
        bubble.appendChild(er);
      }
      addCopy(bubble, reply);
      scrollEnd();
    }

    function send(forced) {
      var text = forced && typeof forced === "string" ? forced : (input.value || "").trim();
      if (!text || pending) return;
      var attachments = pending || [];
      pending = null;
      app.classList.add("chatting");
      history.push({ role: "user", content: text });
      var urls = attachments.map(function (f) { return { url: attachUrl(f.b64, f.mime), mime: f.mime }; });
      addUser(text, urls);
      if (!forced || typeof forced !== "string") { input.value = ""; fit(); }
      updateSend();
      var bubble = addBot();
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var slow = setTimeout(function () { if (ctrl && !ctrl.signal.aborted) ctrl.abort(); }, 90000);
      var payload = { messages: history.slice(-12), model: curModel().id };
      if (attachments.length) payload.attachments = attachments.map(function (f) { return { name: f.name, type: f.mime, data: attachUrl(f.b64, f.mime) }; });
      fetch("/api/ai", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
        clearTimeout(slow);
        var j = res.j || {};
        if (!res.ok || !j.reply) {
          bubble.innerHTML = md(j.error || "The AI service could not answer. Check the AI settings.");
          bubble.classList.add("ai-error");
          scrollEnd();
          return;
        }
        history.push({ role: "assistant", content: j.reply });
        finish(bubble, j.reply, j.error ? { error: String(j.error) } : null);
      }).catch(function (err) {
        clearTimeout(slow);
        var timed = err && err.name === "AbortError";
        bubble.innerHTML = md(timed ? "The answer took too long." : "Network error. Try again.");
        bubble.classList.add("ai-error");
        scrollEnd();
      });
    }

    el.querySelector(".ai-new").addEventListener("click", function () {
      history = []; pending = null;
      msgs.innerHTML = "";
      app.classList.remove("chatting");
      input.value = "";
      fit(); updateSend();
      input.focus();
    });
    var ideas = el.querySelectorAll(".zai-idea");
    for (var i = 0; i < ideas.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var t = btn.textContent.trim();
          input.value = t.replace(/^Search the web$/, "").replace(/^Find something$/, "").trim();
          fit(); updateSend();
          if (t === "Summarize a page" || t === "Explain something") { input.focus(); return; }
          send(t);
        });
      })(ideas[i]);
    }
    el.querySelector("#ai-attach").addEventListener("click", function () { fileInput.click(); });
    fileInput.addEventListener("change", function () {
      var files = [].slice.call(fileInput.files || []).slice(0, 4);
      var left = files.length;
      if (!left) return;
      pending = pending || [];
      files.forEach(function (f) {
        var r = new FileReader();
        r.onload = function () {
          var s = String(r.result || "");
          var b64 = s.indexOf(",") >= 0 ? s.slice(s.indexOf(",") + 1) : "";
          if (b64) pending.push({ name: f.name || "file", mime: f.type || "application/octet-stream", b64: b64 });
          if (--left <= 0) {
            var names = pending.map(function (x) { return x.name; }).join(", ");
            input.placeholder = names ? "Attached: " + names : "Message Zodiac AI";
            fileInput.value = "";
            updateSend();
          }
        };
        r.readAsDataURL(f);
      });
    });

    function consumeQuery() {
      var q = "";
      try { q = sessionStorage.getItem("syndicate.ai.query") || ""; } catch (e) {}
      if (!q) return;
      try { sessionStorage.removeItem("syndicate.ai.query"); } catch (e) {}
      setTimeout(function () { send(q); }, 80);
    }
    consumeQuery();
    el.__syndAiConsume = consumeQuery;
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 60);
  }

  // Re-consume a query if the page is re-activated while already built.
  document.addEventListener("click", function () {}, true);
  window.__syndAiPing = function () {
    var el = document.querySelector("#viewport .pane.active .ai-page");
    if (el && typeof el.__syndAiConsume === "function") el.__syndAiConsume();
  };
  window.__syndAi = { enhance: enhance };
})();
