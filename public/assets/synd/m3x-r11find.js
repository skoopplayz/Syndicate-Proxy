/* Round 11: find in page bar (Ctrl+F / F3 / Ctrl+G). Works on app pages and proxied frames. */
(function () {
  "use strict";
  var R = window.__r11; if (!R || R.find) return;
  var doc = document;
  var st = { bar: null, input: null, cnt: null, prev: null, next: null, marks: [], cur: -1, q: "" };

  function activeDoc() {
    var p = doc.querySelector("#viewport .pane.active"); if (!p) return doc.body;
    var f = p.querySelector("iframe");
    if (f) { try { var d = f.contentDocument; if (d && d.body) return d.body; } catch (e) {} }
    return p.querySelector(".page") || p;
  }
  function ensureFrameStyle(d) {
    if (!d || d === doc || d.getElementById("r11-find-css")) return;
    try {
      var s = d.createElement("style"); s.id = "r11-find-css";
      s.textContent = ".r11-find-mark{background:#fbbc04;color:#000;border-radius:2px;padding:0 1px}.r11-find-mark.r11-cur{background:#f28b82;box-shadow:0 0 0 2px rgba(242,139,130,.55)}";
      (d.head || d.documentElement).appendChild(s);
    } catch (e) {}
  }
  function clearMarks() {
    var parents = [];
    for (var i = 0; i < st.marks.length; i++) {
      var m = st.marks[i], p = m.parentNode; if (!p) continue;
      var d = m.ownerDocument || doc;
      p.replaceChild(d.createTextNode(m.textContent), m);
      if (parents.indexOf(p) < 0) parents.push(p);
    }
    st.marks = []; st.cur = -1;
    for (var j = 0; j < parents.length; j++) { try { parents[j].normalize(); } catch (e) {} }
  }
  function buildBar() {
    if (st.bar) return;
    var b = doc.createElement("div");
    b.className = "r11-find"; b.id = "r11-find"; b.hidden = true; b.setAttribute("role", "search");
    b.innerHTML = '<input id="r11-find-q" type="text" placeholder="Find in page" aria-label="Find in page" autocomplete="off" spellcheck="false"><span class="r11-fcnt" aria-live="polite"></span><button type="button" class="r11-fin-prev" title="Previous match (Shift+Enter)" aria-label="Previous match">&#8593;</button><button type="button" class="r11-fin-next" title="Next match (Enter)" aria-label="Next match">&#8595;</button><button type="button" class="r11-fin-close" title="Close (Esc)" aria-label="Close find bar">&#10005;</button>';
    doc.body.appendChild(b);
    st.bar = b; st.input = b.querySelector("input"); st.cnt = b.querySelector(".r11-fcnt");
    st.prev = b.querySelector(".r11-fin-prev"); st.next = b.querySelector(".r11-fin-next");
    st.input.addEventListener("input", function () { run(false); });
    st.input.addEventListener("keydown", function (ev) {
      ev.stopImmediatePropagation();
      if (ev.key === "Enter") { ev.preventDefault(); ev.stopPropagation(); go(ev.shiftKey ? -1 : 1); }
      else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); stop(); }
    });
    st.prev.addEventListener("click", function () { go(-1); st.input.focus(); });
    st.next.addEventListener("click", function () { go(1); st.input.focus(); });
    b.querySelector(".r11-fin-close").addEventListener("click", function () { stop(); });
  }
  function count() {
    if (!st.cnt) return;
    st.cnt.textContent = !st.q ? "" : (st.marks.length ? (st.cur + 1) + "/" + st.marks.length : "0/0");
    if (st.prev) st.prev.disabled = !st.marks.length;
    if (st.next) st.next.disabled = !st.marks.length;
  }
  function curScroll() {
    for (var i = 0; i < st.marks.length; i++) st.marks[i].classList.toggle("r11-cur", i === st.cur);
    var m = st.marks[st.cur];
    if (m && m.scrollIntoView) { try { m.scrollIntoView({ block: "center", inline: "nearest" }); } catch (e) { try { m.scrollIntoView(); } catch (e2) {} } }
    count();
  }
  function go(d) {
    if (!st.q) return;
    if (!st.marks.length) { run(false); if (!st.marks.length) return; }
    if (!st.marks[st.cur]) st.cur = 0;
    st.cur = (st.cur + d + st.marks.length) % st.marks.length;
    curScroll();
  }
  function run(keep) {
    var qv = (st.input.value || "").trim();
    clearMarks();
    st.q = qv;
    var root = activeDoc(); if (!root) { count(); return; }
    if (!qv) { count(); return; }
    var d = root.ownerDocument || doc;
    ensureFrameStyle(d);
    var lq = qv.toLowerCase(), nodes = [], walk = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = walk.nextNode())) {
      if (!n.nodeValue || n.nodeValue.length < lq.length) continue;
      var p = n.parentNode; if (!p) continue;
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT|SELECT|OPTION)$/.test(p.nodeName)) continue;
      if (p.closest && p.closest(".r11-find,.r11-toast,.r11-modal")) continue;
      nodes.push(n);
    }
    var re = new RegExp(qv.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    for (var i = 0; i < nodes.length && st.marks.length < 1500; i++) {
      var node = nodes[i], text = node.nodeValue, m, last = 0, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        if (!frag) frag = d.createDocumentFragment();
        if (m.index > last) frag.appendChild(d.createTextNode(text.slice(last, m.index)));
        var mk = d.createElement("mark"); mk.className = "r11-find-mark"; mk.textContent = m[0]; frag.appendChild(mk);
        st.marks.push(mk); last = m.index + m[0].length;
      }
      if (frag) {
        if (last < text.length) frag.appendChild(d.createTextNode(text.slice(last)));
        if (node.parentNode) node.parentNode.replaceChild(frag, node);
      }
    }
    if (st.marks.length) st.cur = keep && st.cur >= 0 ? Math.min(st.cur, st.marks.length - 1) : 0;
    curScroll();
  }
  function open(back, repeat) {
    buildBar();
    if (repeat) {
      if (st.bar.hidden || !st.input.value.trim()) return;
      run(true); go(back ? -1 : 1); return;
    }
    st.bar.hidden = false;
    var sel = "";
    try { var d = activeDoc(), w = (d && d.defaultView) || window; sel = String((w.getSelection && w.getSelection()) || "").toString().trim(); } catch (e) {}
    if (sel && sel.length <= 80 && !st.input.value) st.input.value = sel;
    st.input.focus(); st.input.select();
    if (st.input.value.trim()) run(false); else { clearMarks(); st.q = ""; count(); }
  }
  function stop() {
    clearMarks(); st.q = "";
    if (st.bar) st.bar.hidden = true;
    if (st.input && st.input.value) st.input.value = "";
    try { var d = activeDoc(); if (d && d.defaultView) d.defaultView.focus(); else window.focus(); } catch (e) {}
  }
  R.find = { open: open, stop: stop };
  doc.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && st.bar && !st.bar.hidden) { ev.preventDefault(); ev.stopImmediatePropagation(); stop(); }
  }, true);
})();
