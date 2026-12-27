(function () {
  "use strict";
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function favUrl(d) { return "/api/favicon?u=" + encodeURIComponent(d); }
  // ---- Chrome Web Store: reference hero and top categories -------------------
  var WS_APPS = [["translate.google.com", "#fff"], ["zoom.us", "#2d8cff"], ["drive.google.com", "#fff"], ["medium.com", "#1a8917"], ["figma.com", "#fff"], ["todoist.com", "#e44332"]];
  function webStore() {
    var cp = q(".zcp.z-ws"); if (!cp || cp.getAttribute("data-ref")) return;
    cp.setAttribute("data-ref", "1");
    var top = cp.querySelector(".ws-top");
    var chips = cp.querySelector(".ws-chips");
    var tabs = document.createElement("div"); tabs.className = "ws-tabs";
    tabs.innerHTML = '<button class="on">Discover</button><button>Extensions</button><button>Themes</button>';
    tabs.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; qa("button", tabs).forEach(function (x) { x.classList.toggle("on", x === b); }); });
    var hero = document.createElement("section"); hero.className = "ws-hero";
    hero.innerHTML = '<h1>Welcome to the Chrome Web Store</h1><p>Supercharge your browser with extensions and themes for Chrome</p>' +
      '<div class="ws-apps">' + WS_APPS.map(function (a) { return '<span class="ws-app" style="--bg:' + a[1] + '"><img alt="" src="' + favUrl(a[0]) + '"></span>'; }).join("") + '</div>' +
      '<button class="ws-see" type="button">See collection</button>';
    var cats = document.createElement("section"); cats.className = "ws-topcats";
    cats.innerHTML = '<h2>Top categories</h2><div class="ws-catgrid">' +
      [["Shopping", "#dbe1ff", "#1a1f36"], ["Entertainment", "#e8e8e8", "#3c4043"], ["Tools", "#d2e7ff", "#174ea6"], ["Art & Design", "#c9f0d5", "#0d652d"]].map(function (c) {
        return '<button class="ws-cat" style="--b:' + c[1] + ';--f:' + c[2] + '"><span>' + c[0] + '</span></button>';
      }).join("") + '</div>';
    var anchor = chips || top;
    if (anchor) { anchor.insertAdjacentElement("afterend", tabs); tabs.insertAdjacentElement("afterend", hero); hero.insertAdjacentElement("afterend", cats); }
    else cp.appendChild(hero);
  }

  function tickWS() {
    try { webStore(); } catch (e) {}
  }
  setInterval(tickWS, 500);
  setTimeout(tickWS, 450);
})();
