/* ===== Round 7a: Chrome-style theme engine (24 themes, light + dark palettes) ===== */
(function () {
  "use strict";
  function hex(h) { h = String(h || "#0b57d0").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function toHex(a) { return "#" + a.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return toHex(A.map(function (v, i) { return v + (B[i] - v) * t; })); }
  var THEMES = [
    ["classic", "Chrome Classic", "#0b57d0", "#8ab4f8"], ["ocean", "Ocean", "#007b83", "#4dd0e1"],
    ["forest", "Forest", "#146c2e", "#81c995"], ["moss", "Moss", "#33691e", "#aed581"],
    ["rose", "Rose", "#b3261e", "#f6aea9"], ["sunset", "Sunset", "#c25e00", "#fdd663"],
    ["amber", "Amber", "#8f5e00", "#fdd663"], ["coral", "Coral", "#b03a2e", "#f6aea9"],
    ["sand", "Sand", "#7a5c2e", "#e8c88a"], ["slate", "Slate", "#37474f", "#b0bec5"],
    ["graphite", "Graphite", "#3c4043", "#9aa0a6"], ["midnight", "Midnight", "#1a73e8", "#8ab4f8"],
    ["deepsea", "Deep Sea", "#004d66", "#4fc3f7"], ["mint", "Mint", "#00796b", "#80cbc4"],
    ["sage", "Sage", "#4b6b3c", "#a5d6a7"], ["sky", "Sky", "#0277bd", "#81d4fa"],
    ["harbor", "Harbor", "#2c5282", "#90cdf4"], ["clay", "Clay", "#8d4b2c", "#e6b89c"],
    ["ember", "Ember", "#a63c06", "#f9ab76"], ["berry", "Berry", "#9c1c4d", "#f48fb1"],
    ["storm", "Storm", "#455a64", "#b0bec5"], ["lemon", "Lemon", "#7a6b00", "#fff176"],
    ["lime", "Lime", "#3f7d00", "#aed581"], ["steel", "Steel", "#546e7a", "#cfd8dc"]
  ];
  var ACC = [["#0b57d0", "Chrome blue"], ["#146c2e", "Green"], ["#b3261e", "Red"], ["#8f5e00", "Amber"], ["#007b83", "Teal"], ["#c2185b", "Pink"]];
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function theme(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i][0] === id) return THEMES[i]; return THEMES[0]; }
  function mode() {
    var r = document.documentElement;
    if (r.classList.contains("incognito")) return "dark";
    var t = r.getAttribute("data-theme");
    if (t === "dark") return "dark";
    if (t === "light") return "light";
    try { return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; } catch (e) { return "light"; }
  }
  function apply() {
    var id = get("syndicate.themePreset", "classic"), T = theme(id), dark = mode() === "dark";
    var acc = get("syndicate.accent", ""), a = acc || (dark ? T[3] : T[2]), custom = id !== "classic";
    var palette = dark ? ["#1b1b1d", "#242427", "#2c2d31", "#1e1f22", "#2b2b2f", "#2c2c30", "#3c4043"] : ["#ffffff", "#ffffff", "#ffffff", "#dee1e6", "#f1f3f4", "#f1f3f4", "#dadce0"];
    var k0 = custom ? (dark ? 0.86 : 0.9) : 1;
    var bg = custom ? mix(a, palette[0], k0) : palette[0], card = custom ? mix(a, palette[1], dark ? 0.9 : 0.95) : palette[1];
    var tb = custom ? mix(a, palette[2], dark ? 0.82 : 0.88) : palette[2], ts = custom ? mix(a, palette[3], 0.86) : palette[3];
    var omni = custom ? mix(a, palette[4], 0.88) : palette[4], chip = custom ? mix(a, palette[5], 0.88) : palette[5], sep = palette[6];
    var text = dark ? "#e3e3e3" : "#202124", text2 = dark ? "#9aa0a6" : "#5f6368";
    var p = dark ? mix(a, "#ffffff", 0.7) : mix(a, "#ffffff", 0.84);
    var panel = dark ? mix(a, "#1f1f1f", custom ? 0.93 : 1) : "#ffffff";
    var vars = {
      "--cr-primary": a, "--cr-blue": a, "--cr-bg": bg, "--cr-toolbar": tb, "--cr-tabstrip": ts, "--cr-tab": ts,
      "--cr-tab-hover": dark ? mix(a, "#323639", 0.86) : mix(a, "#cfd2d7", 0.86), "--cr-tab-active": dark ? mix(a, "#3c3c3c", 0.88) : "#ffffff",
      "--cr-omnibox": omni, "--cr-omnibox-hover": dark ? mix(a, "#343438", 0.86) : mix(a, "#e8eaed", 0.88),
      "--cr-ntp-bg": bg, "--cr-card": card, "--cr-chip": chip, "--cr-text": text, "--cr-text-2": text2,
      "--cr-sep": sep, "--cr-card-border": sep, "--cr-on-primary": dark ? "#062e6f" : "#ffffff", "--cr-primary-container": p,
      "--cr-on-primary-container": dark ? "#d3e3fd" : mix(a, "#000000", 0.62),
      "--cr-hover": dark ? "rgba(232,234,237,.08)" : "rgba(32,33,36,.06)", "--cr-active": dark ? "rgba(232,234,237,.14)" : "rgba(32,33,36,.12)",
      "--z-bg": bg, "--z-panel": panel, "--z-card": dark ? mix(a, "#292a2d", 0.9) : mix(a, "#f1f3f4", 0.94),
      "--z-text": text, "--z-text-2": dark ? "#c4c7c5" : text2, "--z-field": dark ? mix(a, "#2d2e30", 0.9) : mix(a, "#f1f3f4", 0.9),
      "--z-border": dark ? "#8e918f" : "#747775", "--z-nav-bg": dark ? mix(a, "#0b3a55", 0.52) : a, "--z-nav-text": dark ? mix(a, "#ffffff", 0.72) : "#ffffff",
      "--z-hover": dark ? "rgba(227,227,227,.08)" : "rgba(32,33,36,.08)", "--z-sel": dark ? "rgba(227,227,227,.12)" : "rgba(32,33,36,.1)",
      "--m3-primary": a, "--m3-on-primary": dark ? mix(a, "#000000", 0.72) : "#ffffff", "--m3-primary-container": p,
      "--m3-on-primary-container": dark ? "#d3e3fd" : mix(a, "#000000", 0.62), "--m3-surface": bg,
      "--m3-surface-low": dark ? mix(a, "#1f2023", 0.94) : mix(a, "#f7f9fc", 0.96),
      "--m3-surface-container": dark ? mix(a, "#24262a", 0.92) : mix(a, "#f0f4f9", 0.94),
      "--m3-surface-high": dark ? mix(a, "#2b2d32", 0.92) : mix(a, "#e9eef5", 0.92),
      "--m3-on-surface": text, "--m3-on-surface-var": text2, "--m3-outline-var": dark ? "#444746" : "#c4c7c5",
      "--m3-secondary-container": dark ? mix(a, "#20364f", 0.5) : mix(a, "#ffffff", 0.78),
      "--m3-on-secondary-container": dark ? mix(a, "#ffffff", 0.75) : mix(a, "#000000", 0.65),
      "--ch-bg": bg, "--ch-surface": dark ? mix(a, "#242427", 0.92) : "#ffffff", "--ch-blue": a,
      "--ch-blue-solid": dark ? a : mix(a, "#000000", 0.12), "--ch-text": dark ? "#e8eaed" : "#202124", "--ch-text2": text2, "--ch-sep": sep,
      "--ch-hover": dark ? "rgba(255,255,255,.09)" : "rgba(32,33,36,.06)"
    };
    var root = document.documentElement;
    for (var k in vars) if (root.style.getPropertyValue(k) !== vars[k]) root.style.setProperty(k, vars[k]);
    if (root.getAttribute("data-syn-theme") !== id) root.setAttribute("data-syn-theme", id);
    var md = dark ? "dark" : "light"; if (root.getAttribute("data-syn-mode") !== md) root.setAttribute("data-syn-mode", md);
  }
  window.__r7th = { THEMES: THEMES, ACC: ACC, theme: theme, mode: mode, apply: apply, get: get, set: set, mix: mix };
  try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply); } catch (e) {}
  setInterval(function () { try { apply(); } catch (e) {} }, 220);
  setTimeout(function () { try { apply(); } catch (e) {} }, 60);
})();
