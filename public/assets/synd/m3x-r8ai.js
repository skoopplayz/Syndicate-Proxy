/* Round 8 AI page shell: builds the page markup with a persistent left chat sidebar */
(function () {
  "use strict";
  function build(el) {
    var R = window.__R8AI; if (!R) return;
    var stored = ""; try { stored = localStorage.getItem("syndicate.ai.model") || ""; } catch (e) {}
    var model = R.M.some(function (m) { return m[0] === stored; }) ? stored : R.M[0][0];
    el.className = "page ai-page r8-ai";
    el.setAttribute("data-r8ai", "1");
    el.innerHTML =
      '<aside class="r8-ai-side" aria-label="Chats">' +
        '<div class="r8-ai-brand"><span class="r8-ai-mark">' + R.LOGO + "</span><span>Syndicate AI</span></div>" +
        '<button type="button" class="r8-ai-new">' + R.PLUS + "<span>New chat</span></button>" +
        '<div class="r8-ai-slabel">Recent chats</div>' +
        '<div class="r8-ai-list" id="r8-ai-list"></div>' +
        '<div class="r8-ai-side-foot">' + R.CHAT + '<span id="r8-ai-count">0 chats</span></div>' +
      "</aside>" +
      '<main class="r8-ai-main">' +
        '<header class="r8-ai-head">' +
          '<button type="button" class="r8-ai-menu" title="Chats" aria-label="Chats">' + R.MENU + "</button>" +
          '<span class="r8-ai-title" id="r8-ai-title">New chat</span><span class="r8-ai-sp"></span>' +
          '<div class="r8-ai-model-wrap">' +
            '<button type="button" class="r8-ai-model" aria-haspopup="listbox" aria-expanded="false"><span id="r8-ai-mname">' + R.esc(R.mInfo(model)[1]) + "</span>" + R.CHEV + "</button>" +
            '<div class="r8-ai-mm" role="listbox" hidden>' + R.M.map(function (m) { return '<button type="button" role="option" class="r8-ai-mi' + (m[0] === model ? " on" : "") + '" data-m="' + R.esc(m[0]) + '"><span class="r8-ai-min">' + R.esc(m[1]) + '</span><span class="r8-ai-mip">' + R.esc(m[2]) + "</span></button>"; }).join("") + "</div>" +
          "</div>" +
        "</header>" +
        '<div class="r8-ai-scroll" id="r8-ai-scroll">' +
          '<div class="r8-ai-home" id="r8-ai-home">' +
            '<div class="r8-ai-hero">' + R.LOGO + "</div>" +
            "<h2>How can I help you today?</h2>" +
            "<p>Ask anything, or let Syndicate AI help with the page you are on.</p>" +
            '<div class="r8-ai-ideas">' +
              '<button type="button" class="r8-ai-idea" data-idea="Summarize the page I am on">' + R.SP + "<span>Summarize a page</span></button>" +
              '<button type="button" class="r8-ai-idea" data-idea="Search the web for ">' + R.SP + "<span>Search the web</span></button>" +
              '<button type="button" class="r8-ai-idea" data-idea="Help me plan ">' + R.SP + "<span>Plan something</span></button>" +
              '<button type="button" class="r8-ai-idea" data-idea="Explain ">' + R.SP + "<span>Explain a topic</span></button>" +
            "</div>" +
          "</div>" +
          '<div class="r8-ai-msgs" id="r8-ai-msgs"></div>' +
        "</div>" +
        '<div class="r8-ai-compose">' +
          '<form class="r8-ai-form" id="r8-ai-form">' +
            '<textarea id="r8-ai-input" rows="1" placeholder="Ask Syndicate AI" aria-label="Ask Syndicate AI"></textarea>' +
            '<div class="r8-ai-frow">' +
              '<button type="button" class="r8-ai-plus" title="Add context from the current page" aria-label="Add context">' + R.PLUS + "</button>" +
              '<span class="r8-ai-sp"></span>' +
              '<button type="submit" class="r8-ai-send" title="Send" aria-label="Send">' + R.SEND + "</button>" +
            "</div>" +
          "</form>" +
          '<div class="r8-ai-hint">Syndicate AI can make mistakes. Check important information.</div>' +
        "</div>" +
      "</main>";
  }
  function tick() {
    try {
      if (!window.__R8AI) return;
      var bar = document.getElementById("urlbar"); var u = bar ? (bar.value || "").trim() : "";
      if (u !== "syndicate://ai" && u !== "syndicate://ai/") return;
      var panes = document.querySelectorAll("#viewport .pane.active .page"); if (!panes.length) return;
      var page = panes[panes.length - 1];
      if (page.classList.contains("r8-ai")) return;
      build(page);
    } catch (e) {}
  }
  window.__r8aiTick = tick;
  setInterval(tick, 100);
  setTimeout(tick, 30);
  document.addEventListener("click", function () { setTimeout(tick, 20); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Enter") setTimeout(tick, 30); }, true);
})();
