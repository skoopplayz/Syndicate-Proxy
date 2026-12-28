// Favicon fallback: if a favicon fails to load, remove the broken image so the
// tab or bookmark keeps a clean look instead of a broken-image icon.
document.addEventListener("error", function (e) {
  var t = e.target;
  if (!t || !t.classList || !t.classList.contains("fav-img")) return;
  var alt = t.getAttribute("data-fb");
  if (alt) { var s = document.createElement("span"); s.textContent = alt; t.replaceWith(s); return; }
  t.remove();
}, true);
// Favicon requests: retry once with a cache-busting param if the first load fails.
(function () {
  var seen = new WeakSet();
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains("fav-img") || seen.has(t)) return;
    seen.add(t);
    var src = t.getAttribute("src") || "";
    if (src.indexOf("/api/favicon") === 0 && src.indexOf("&r=1") < 0) t.setAttribute("src", src + "&r=1");
  }, true);
})();
// Load the Zodiac layer: stylesheet plus the search engine and page modules.
// Each is added only when index.html did not already include it.
(function () {
  if (!document.querySelector('link[href="/assets/css/zodiac.css"]')) {
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "/assets/css/zodiac.css";
    document.head.appendChild(l);
  }
  if (!document.querySelector('link[href="/assets/css/m3.css"]')) {
    var m = document.createElement("link");
    m.rel = "stylesheet";
    m.href = "/assets/css/m3.css";
    document.head.appendChild(m);
  }
  function load(src) {
    if (document.querySelector('script[src="' + src + '"]')) return;
    var s = document.createElement("script");
    s.src = src;
    document.body.appendChild(s);
  }
  // Base style layers. Later rounds add their own CSS from script; these older
  // layers have no script loader, so add them here in cascade order.
  ["m3x.css", "m3x-r3a.css", "m3x-r3b.css", "m3x-r4.css", "m3x-r4b.css", "m3x-r4c.css", "m3x-r5.css", "m3x-r5tab.css", "m3x-r5b.css", "m3x-r6a.css", "m3x-r6b.css", "m3x-r6b2.css", "m3x-r6c.css", "m3x-r6c2.css", "m3x-r7styles.css", "m3x-r7themes.css", "m3x-r7ext.css", "m3x-r7bm.css"].forEach(function (f) {
    var h = "/assets/synd/" + f;
    if (document.querySelector('link[href="' + h + '"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = h;
    document.head.appendChild(l);
  });
  load("/assets/synd/m3x.js");
  load("/assets/js/searchengine.js");
  load("/assets/js/zodiac.js");
  load("/assets/js/zodfix.js");
  load("/assets/js/synd-chrome.js");
  load("/assets/js/synd-side.js");
  load("/assets/synd/synd-fix.js");
  load("/assets/synd/synd-m3.js");
  load("/assets/js/r9fix.js");
})();
// PWA: manifest, icons and the install prompt script.
(function () {
  function meta(name, content) { if (document.querySelector('meta[name="' + name + '"]')) return; var m = document.createElement("meta"); m.name = name; m.content = content; document.head.appendChild(m); }
  function link(rel, href) { if (document.querySelector('link[rel="' + rel + '"]')) return; var l = document.createElement("link"); l.rel = rel; l.href = href; document.head.appendChild(l); }
  link("manifest", "/manifest.webmanifest");
  link("apple-touch-icon", "/assets/icons/icon-192.png");
  meta("theme-color", "#EA4335");
  meta("mobile-web-app-capable", "yes");
  meta("apple-mobile-web-app-capable", "yes");
  meta("apple-mobile-web-app-title", "Syndicate");
  if (!document.querySelector('script[src="/assets/js/install.js"]')) {
    var s = document.createElement("script"); s.src = "/assets/js/install.js"; document.body.appendChild(s);
  }
})();
