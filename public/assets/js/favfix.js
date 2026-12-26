// Favicon fallback: if a favicon fails to load, hide the broken image so the
// tab or bookmark keeps a clean look instead of a broken-image icon.
document.addEventListener("error", function (e) {
  var t = e.target;
  if (!t || !t.classList || !t.classList.contains("fav-img")) return;
  var alt = t.getAttribute("data-fb");
  if (alt) { var s = document.createElement("span"); s.textContent = alt; t.replaceWith(s); return; }
  t.remove();
}, true);
