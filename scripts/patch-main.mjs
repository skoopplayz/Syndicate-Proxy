// Patch the browser client source before bundling. Each rule is a plain text
// replacement on client/main.ts, applied once per build. The rules add:
// - the app-side tab order hook (drag and drop updates the real tab order)
// - the search engine list + setter (search bar engine switch), Google default
// - removal of Syndicate accounts (profile button, profile name, profile menu)
// - the new tab extension override (chrome_url_overrides.newtab)
// - the tab loading state class for the loading animation
// The rules are idempotent: if a rule already ran (or main.ts already has the
// change), nothing is replaced.
const RULES_ = [
  [
    'type Settings = { theme: "system" | "light" | "dark"; search: "ddg" | "google" | "bing"; bookmarksBar: boolean; homepage?: string };',
    'type Settings = { theme: "system" | "light" | "dark"; search: string; bookmarksBar: boolean; homepage?: string };',
  ],
  [
    'let settings: Settings = { theme: "system", search: "google", bookmarksBar: true, ...store.get("settings", {}) };',
    'let settings: Settings = { theme: "system", search: "google", bookmarksBar: true, ...store.get("settings", {}) };\n// Older builds defaulted to DuckDuckGo. Move people who never picked an engine to Google.\nif (!store.get("searchPicked", false) && settings.search === "ddg") { settings.search = "google"; store.set("settings", settings); }',
  ],
  [
    '  "syndicate://apps": "Apps", "syndicate://apps/": "Apps", "syndicate://games": "Games", "syndicate://games/": "Games",\n};',
    '  "syndicate://apps": "Apps", "syndicate://apps/": "Apps", "syndicate://games": "Games", "syndicate://games/": "Games",\n  "syndicate://ai": "AI Mode", "syndicate://ai/": "AI Mode",\n};',
  ],
  [
    'function searchUrl(q: string) {\n  const enc = encodeURIComponent(q);\n  if (settings.search === "google") return `https://www.google.com/search?q=${enc}`;\n  if (settings.search === "bing") return `https://www.bing.com/search?q=${enc}`;\n  return `https://duckduckgo.com/?q=${enc}`;\n}',
    'const SEARCH_URLS: Record<string, string> = {\n  google: "https://www.google.com/search?q=",\n  ddg: "https://duckduckgo.com/?q=",\n  bing: "https://www.bing.com/search?q=",\n  brave: "https://search.brave.com/search?q=",\n  yahoo: "https://search.yahoo.com/search?p=",\n  ecosia: "https://www.ecosia.org/search?q=",\n  startpage: "https://www.startpage.com/sp/search?query=",\n};\nfunction searchUrl(q: string) {\n  return (SEARCH_URLS[settings.search] || SEARCH_URLS.google) + encodeURIComponent(q);\n}',
  ],
  [
    'function renderTabs() {\n  tabsEl.innerHTML = tabs.map((t) => {\n    const fav = t.kind === "internal"\n      ? ic(t.url.includes("settings") ? "settings" : t.url.includes("history") ? "history" : t.url.includes("bookmarks") ? "bookmark" : t.url.includes("extensions") || t.url.includes("webstore") ? "ext" : t.url.includes("apps") ? "apps" : t.url.includes("games") ? "games" : "search")\n      : favImg(t.url);',
    'function applyTabOrder() {\n  const ids = store.get<number[]>("tabOrder", []);\n  if (!Array.isArray(ids) || !ids.length) return;\n  tabs.sort((a, b) => {\n    const ia = ids.indexOf(a.id), ib = ids.indexOf(b.id);\n    return (ia < 0 ? 1e9 + a.id : ia) - (ib < 0 ? 1e9 + b.id : ib);\n  });\n}\nfunction setTabOrder(ids: number[]) {\n  if (!Array.isArray(ids)) return;\n  store.set("tabOrder", ids.map((n) => Number(n)).filter((n) => !isNaN(n)));\n  applyTabOrder();\n  renderTabs();\n}\n(window as any).__syndSetTabOrder = setTabOrder;\n(window as any).__syndSetSearch = (id: string) => {\n  settings.search = SEARCH_URLS[id] ? id : "google";\n  saveSettings();\n  store.set("searchPicked", true);\n  try { (window as any).__syndSearchChanged?.(); } catch {}\n};\nfunction renderTabs() {\n  applyTabOrder();\n  tabsEl.innerHTML = tabs.map((t) => {\n    const fav = t.kind === "internal"\n      ? ic(t.url.includes("settings") ? "settings" : t.url.includes("history") ? "history" : t.url.includes("bookmarks") ? "bookmark" : t.url.includes("extensions") || t.url.includes("webstore") ? "ext" : t.url.includes("apps") ? "apps" : t.url.includes("games") ? "games" : t.url.includes("syndicate://ai") ? "spark" : "search")\n      : favImg(t.url);',
  ],
  [
    '  btn.title = on ? "Edit bookmark" : "Bookmark this tab";\n  const p = $("#btn-profile");\n  if (p) p.title = profileName() ? `Syndicate profile: ${profileName()}` : "Syndicate profile";\n}',
    '  btn.title = on ? "Edit bookmark" : "Bookmark this tab";\n}',
  ],
  [
    '$("#btn-profile").addEventListener("click", () => openProfileMenu());\n',
    '',
  ],
  [
    'function profileName() { return store.get<string>("profileName", ""); }\nfunction pageSettings(): HTMLElement {',
    'function pageSettings(): HTMLElement {',
  ],
  [
    '      <select class="select" data-set="search">\n        <option value="ddg" ${settings.search === "ddg" ? "selected" : ""}>DuckDuckGo</option>\n        <option value="google" ${settings.search === "google" ? "selected" : ""}>Google</option>\n        <option value="bing" ${settings.search === "bing" ? "selected" : ""}>Bing</option>\n      </select></div></div>\n    <div class="cp-sub">You and Syndicate</div>\n    <div class="card"><div class="row"><div class="rtext"><div class="rname">Profile name</div><div class="rdesc">A local name shown on the profile button. Full Syndicate accounts come in a later slice.</div></div>\n      <input class="select" data-set="profileName" placeholder="Profile" value="${esc(profileName())}"></div></div>\n    <div class="cp-sub">System</div>',
    '      <select class="select" data-set="search">\n        <option value="google" ${settings.search === "google" ? "selected" : ""}>Google</option>\n        <option value="ddg" ${settings.search === "ddg" ? "selected" : ""}>DuckDuckGo</option>\n        <option value="bing" ${settings.search === "bing" ? "selected" : ""}>Bing</option>\n        <option value="brave" ${settings.search === "brave" ? "selected" : ""}>Brave Search</option>\n        <option value="yahoo" ${settings.search === "yahoo" ? "selected" : ""}>Yahoo</option>\n        <option value="ecosia" ${settings.search === "ecosia" ? "selected" : ""}>Ecosia</option>\n        <option value="startpage" ${settings.search === "startpage" ? "selected" : ""}>Startpage</option>\n      </select></div></div>\n    <div class="cp-sub">System</div>',
  ],
  [
    '    if (t.dataset.set === "search") { settings.search = t.value as Settings["search"]; saveSettings(); }\n    if (t.dataset.set === "profileName") { store.set("profileName", t.value.trim()); updateStar(); toast("Profile name saved"); }',
    '    if (t.dataset.set === "search") { settings.search = String(t.value || "google"); saveSettings(); store.set("searchPicked", true); try { (window as any).__syndSearchChanged?.(); } catch {} }',
  ],
  [
    'function openProfileMenu() {\n  const cur = profileName();\n  const next = window.prompt("Syndicate profile name", cur || "");\n  if (next === null) return;\n  store.set("profileName", next.trim());\n  updateStar();\n  toast(next.trim() ? "Profile: " + next.trim() : "Profile name cleared");\n}\n',
    '',
  ],
  [
    '  else page.appendChild(pageNewTab());\n  tab.pane.appendChild(page);\n}',
    '  else if (renderNewTabOverride(tab)) return;\n  else page.appendChild(pageNewTab());\n  tab.pane.appendChild(page);\n}\n// Extensions with chrome_url_overrides.newtab replace the built-in New Tab page.\nfunction renderNewTabOverride(tab: Tab): boolean {\n  if (!sapphire || typeof (sapphire as any).getNewTabOverride !== "function") return false;\n  let ov: any = null;\n  try { ov = (sapphire as any).getNewTabOverride(); } catch { ov = null; }\n  if (!ov || !ov.extId || !ov.page || typeof (sapphire as any).mountNewTabPage !== "function") return false;\n  tab.pane.innerHTML = "";\n  const page = document.createElement("div");\n  page.className = "page ntp-ext";\n  const iframe = document.createElement("iframe");\n  iframe.setAttribute("allow", "fullscreen; clipboard-read; clipboard-write; autoplay; camera; microphone; geolocation");\n  iframe.setAttribute("allowfullscreen", "true");\n  page.appendChild(iframe);\n  tab.pane.appendChild(page);\n  tab.iframe = iframe;\n  tab.frame = undefined;\n  tab.loaded = true;\n  tab.loadingSince = undefined;\n  const extId = String(ov.extId), extPage = String(ov.page);\n  bootProxy().then(async () => {\n    if (!sapphire) return;\n    try { await (sapphire as any).mountNewTabPage(iframe, extId, extPage, tab.id); }\n    catch (err) { console.warn("[syndicate] new tab extension failed", err); }\n  }).catch(() => {});\n  return true;\n}',
  ],
  [
    '      sapphire.onChange(() => { renderPinned(); if (activeTab()?.url.startsWith("syndicate://extensions")) renderInternal(activeTab()); });',
    '      sapphire.onChange(() => { renderPinned(); for (const t of tabs) if (t.kind === "internal" && (t.url.startsWith("syndicate://newtab") || t.url.startsWith("syndicate://extensions"))) renderInternal(t); });',
  ],
  [
    '    return `<div class="tab ${t.id === activeId ? "active" : ""}" data-id="${t.id}" role="tab" title="${esc(t.title)}">',
    '    return `<div class="tab ${t.id === activeId ? "active" : ""}${t.kind === "web" && t.loadingSince && !t.loaded ? " loading" : ""}" data-id="${t.id}" role="tab" title="${esc(t.title)}">',
  ],
  [
    '    if (tab.iframe && doc) tab.loaded = true;\n  } catch {}\n}',
    '    if (tab.iframe && doc && !tab.loaded) { tab.loaded = true; renderTabs(); }\n  } catch {}\n}',
  ],
  [
    '  toastTimer = window.setTimeout(() => { el.hidden = true; }, ms);\n}\nconst tabs: Tab[] = [];',
    '  toastTimer = window.setTimeout(() => { el.hidden = true; }, ms);\n}\n(window as any).__syndToast = (m: string, ms?: number) => toast(String(m), ms);\nconst tabs: Tab[] = [];',
  ],
  [
    'function renderPinned() {\n  const host = $("#pinned-exts");',
    '(window as any).__syndTogglePin = (id: string) => togglePin(id);\n(window as any).__syndReloadExt = () => { if (activeTab()?.url.startsWith("syndicate://extensions")) renderInternal(activeTab()); };\nfunction renderPinned() {\n  const host = $("#pinned-exts");',
  ],
];

export const RULES = RULES_;
export function patchMain(src) {
  let out = src;
  for (const [from, to] of RULES) {
    if (from === to) continue;
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

export const PATCH_MARKER = "__syndSetTabOrder";
