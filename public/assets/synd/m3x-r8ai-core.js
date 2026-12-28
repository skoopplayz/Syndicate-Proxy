/* Round 8 AI core: styles, icons, markdown and chat storage helpers */
(function () {
  "use strict";
  try {
    ["/assets/synd/m3x-r8ai.css", "/assets/synd/m3x-r8ai-b.css"].forEach(function (u, i) {
      var id = i ? "synd-r8ai-css-b" : "synd-r8ai-css";
      if (!document.getElementById(id)) { var l = document.createElement("link"); l.id = id; l.rel = "stylesheet"; l.href = u; (document.head || document.documentElement).appendChild(l); }
    if (!document.getElementById("synd-r8ai-css-c")) { var lc = document.createElement("link"); lc.id = "synd-r8ai-css-c"; lc.rel = "stylesheet"; lc.href = "/assets/synd/m3x-r8ai-c.css"; (document.head || document.documentElement).appendChild(l); }
    });
  } catch (e) {}
  var M = [["gpt-6-luna", "GPT-6 Luna", "OpenAI"], ["claude-haiku-5-5", "Claude Haiku 5.5", "Anthropic"], ["mistral-small-2603", "Mistral Small", "Mistral AI"], ["gpt-5.4-mini", "GPT 5.4 Mini", "OpenAI"], ["tinfoil/gemma4-31b", "Gemma 4 31B", "Google"], ["tinfoil/gpt-oss-120b", "GPT OSS 120B", "Tinfoil"]];
  var SP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" fill="currentColor"/><path d="M19 14l.9 2.1L22 17l-2.2.9L19 20l-.9-2.1L16 17l2.1-.9z" fill="currentColor" opacity=".85"/></svg>';
  var LOGO = '<img class="r8-ai-logo" src="/assets/icons/maskable-512.png" alt="Syndicate" draggable="false">';
  var SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l16-8L4 4v6l10 2-10 2z" fill="currentColor"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/></svg>';
  var TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/></svg>';
  var CHEV = '<svg class="r8-ai-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5L6 7.5L9 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" fill="currentColor"/></svg>';
  var MENU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z" fill="currentColor"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.55 17.6L4.4 12.45l1.4-1.4 3.75 3.75 8.65-8.65 1.4 1.4z" fill="currentColor"/></svg>';
  var CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM7 9h10v2H7V9zm8 4H7v-2h8v2zm2-6H7V5h10v2z" fill="currentColor"/></svg>';
  var KEY = "syndicate.ai.chats";
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify((a || []).slice(0, 80))); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function inline(s) { return s.replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>"); }
  function md(src) {
    var parts = String(src || "").split(/```/), out = "";
    for (var i = 0; i < parts.length; i++) {
      if (i % 2) { out += '<pre><code>' + esc(parts[i].replace(/^[a-zA-Z0-9_+\-]*\n/, "").replace(/\n$/, "")) + "</code></pre>"; continue; }
      var lines = esc(parts[i]).split("\n"), buf = [], list = null, lt = "";
      function flush() {
        if (buf.length) { out += "<p>" + buf.map(inline).join("<br>") + "</p>"; buf = []; }
        if (list) { out += "<" + lt + ">" + list.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</" + lt + ">"; list = null; }
      }
      for (var j = 0; j < lines.length; j++) {
        var ln = lines[j], ul = ln.match(/^\s*[-*•]\s+(.*)$/), ol = ln.match(/^\s*\d+[.)]\s+(.*)$/), hd = ln.match(/^\s*#{1,4}\s+(.*)$/);
        if (ul || ol) { if (buf.length) flush(); var t = ul ? "ul" : "ol"; if (list && lt !== t) flush(); if (!list) { list = []; lt = t; } list.push((ul || ol)[1]); }
        else if (hd) { flush(); out += "<h4>" + inline(hd[1]) + "</h4>"; }
        else if (!ln.trim()) flush();
        else { if (list) flush(); buf.push(ln); }
      }
      flush();
    }
    return out;
  }
  function when(ts) { var ms = Date.now() - (ts || Date.now()); if (ms < 60000) return "Just now"; if (ms < 3600000) return Math.floor(ms / 60000) + " min ago"; if (ms < 86400000) return Math.floor(ms / 3600000) + " h ago"; if (ms < 604800000) return Math.floor(ms / 86400000) + " d ago"; return new Date(ts).toLocaleDateString(); }
  function mInfo(id) { for (var i = 0; i < M.length; i++) if (M[i][0] === id) return M[i]; return M[0]; }
  window.__R8AI = { M: M, SP: SP, LOGO: LOGO, SEND: SEND, PLUS: PLUS, TRASH: TRASH, CHEV: CHEV, COPY: COPY, MENU: MENU, CHECK: CHECK, CHAT: CHAT, KEY: KEY, load: load, save: save, esc: esc, md: md, when: when, mInfo: mInfo };
})();
