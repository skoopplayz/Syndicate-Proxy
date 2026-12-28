/* Round 8 Chrome Web Store: apply the refreshed light/dark layout */
(function () {
  "use strict";
  try {
    if (!document.getElementById("synd-r8store-css")) {
      var lk = document.createElement("link"); lk.id = "synd-r8store-css"; lk.rel = "stylesheet"; lk.href = "/assets/synd/m3x-r8store.css";
      (document.head || document.documentElement).appendChild(lk);
      var lk2 = document.createElement("link"); lk2.rel = "stylesheet"; lk2.href = "/assets/synd/m3x-r8store2.css";
      (document.head || document.documentElement).appendChild(lk2);
      var lk3 = document.createElement("link"); lk3.rel = "stylesheet"; lk3.href = "/assets/synd/m3x-r8store3.css";
      (document.head || document.documentElement).appendChild(lk3);
    }
  } catch (e) {}
  function tick() {
    try {
      var bar = document.getElementById("urlbar"); var u = bar ? (bar.value || "").trim() : "";
      var store = document.querySelector("#viewport .pane.active .z-ws");
      if (!store) return;
      if (store.classList.contains("r8-ws")) return;
      store.classList.add("r8-ws");
      var hero = store.querySelector(".ws-hero h1");
      if (hero && /^Welcome to/i.test(hero.textContent || "")) hero.textContent = "Extensions for Syndicate";
      var chips = store.querySelector(".ws-chips");
      if (chips && !chips.querySelector('[data-wchip="Dark mode"]')) {
        var b = document.createElement("button"); b.className = "ws-chip"; b.setAttribute("data-wchip", "Dark mode"); b.textContent = "Dark mode"; chips.appendChild(b);
      }
      var live = store.querySelector(".ws-live");
      if (live) live.textContent = "Chrome Web Store";
      var idIn = store.querySelector(".ws-id");
      if (idIn) idIn.placeholder = "Paste an extension link or ID";
    } catch (e) {}
  }
  setInterval(tick, 240);
  setTimeout(tick, 100);
  document.addEventListener("click", function () { setTimeout(tick, 80); }, true);
})();
