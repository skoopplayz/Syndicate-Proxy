import { defaultConfig } from "@mercuryworkshop/scramjet";
import { Controller } from "@mercuryworkshop/scramjet-controller";
import EpoxyTransport from "@mercuryworkshop/epoxy-transport";
import { Sapphire } from "@x8r/sapphire";
const $ = (sel: string, root: ParentNode = document) => root.querySelector(sel) as HTMLElement;
const $$ = (sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as HTMLElement[];
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const ic = (name: string, cls = "ic") => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;
const uid = () => Math.random().toString(36).slice(2, 10);
const urlCodec = {
  encode: (str: string): string => {
    if (!str) return str;
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  decode: (str: string): string => {
    if (!str) return str;
    let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  },
};
type Settings = { theme: "system" | "light" | "dark"; search: "ddg" | "google" | "bing"; bookmarksBar: boolean; homepage?: string };
type Bookmark = { id: string; title: string; url: string; added: number };
type HistoryItem = { url: string; title: string; time: number };
type Tab = {
  id: number;
  kind: "internal" | "web";
  url: string;
  title: string;
  hist: string[];
  idx: number;
  frame?: any;
  iframe?: HTMLIFrameElement;
  pane: HTMLElement;
  loadingSince?: number;
  loaded?: boolean;
  retries: number;
  zoom: number;
  favicon?: string;
};
const store = {
  get<T>(key: string, fallback: T): T {
    try { const v = localStorage.getItem("syndicate." + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key: string, value: unknown) { try { localStorage.setItem("syndicate." + key, JSON.stringify(value)); } catch {} },
};
let settings: Settings = { theme: "system", search: "ddg", bookmarksBar: true, ...store.get("settings", {}) };
let bookmarks: Bookmark[] = store.get("bookmarks", []);
let historyItems: HistoryItem[] = store.get("history", []);
const saveSettings = () => store.set("settings", settings);
const saveBookmarks = () => store.set("bookmarks", bookmarks);
const saveHistory = () => { if (historyItems.length > 2500) historyItems = historyItems.slice(0, 2500); store.set("history", historyItems); };
const mq = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const root = document.documentElement;
  if (settings.theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", settings.theme);
}
mq.addEventListener("change", () => { if (settings.theme === "system") applyTheme(); });
applyTheme();
let toastTimer = 0;
function toast(msg: string, ms = 2200) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, ms);
}
const tabs: Tab[] = [];
let activeId = 0;
let nextTabId = 1;
const viewport = $("#viewport");
const tabsEl = $("#tabs");
let sapphire: Sapphire | null = null;
let controller: Controller | null = null;
let bootState: "idle" | "booting" | "ready" | "failed" = "idle";
let bootPromise: Promise<void> | null = null;
let config: any = { prefix: "/~/sj/" };
let extPopup: { el: HTMLElement; frame: HTMLIFrameElement; extId: string } | null = null;
const CHROME_PAGES: Record<string, string> = {
  "syndicate://newtab/": "New Tab", "syndicate://newtab": "New Tab", "syndicate://bookmarks": "Bookmarks",
  "syndicate://bookmarks/": "Bookmarks", "syndicate://history": "History", "syndicate://history/": "History",
  "syndicate://settings": "Settings", "syndicate://settings/": "Settings", "syndicate://extensions": "Extensions",
  "syndicate://extensions/": "Extensions", "syndicate://webstore": "Chrome Web Store", "syndicate://webstore/": "Chrome Web Store",
  "syndicate://apps": "Apps", "syndicate://apps/": "Apps", "syndicate://games": "Games", "syndicate://games/": "Games",
};
const isInternal = (url: string) => url.startsWith("syndicate://");
const activeTab = () => tabs.find((t) => t.id === activeId)!;
function hostOf(url: string) { try { return new URL(url).hostname; } catch { return ""; } }
function favSrc(url: string) { const h = hostOf(url); return h ? "/api/favicon?u=" + encodeURIComponent(h) : ""; }
function favLetter(url: string) { return (hostOf(url).replace(/^www\./, "")[0] || "W").toUpperCase(); }
function favImg(url: string, fallbackText?: string) { const s = favSrc(url); const fb = fallbackText || favLetter(url); return s ? `<img class="fav-img" src="${esc(s)}" alt="" data-fb="${esc(fb)}">` : `<span class="fav-fb">${esc(fb)}</span>`; }
function displayUrl(url: string) {
  return url.startsWith("syndicate://") ? url.replace(/\/$/, "") : url;
}
function searchUrl(q: string) {
  const enc = encodeURIComponent(q);
  if (settings.search === "google") return `https://www.google.com/search?q=${enc}`;
  if (settings.search === "bing") return `https://www.bing.com/search?q=${enc}`;
  return `https://duckduckgo.com/?q=${enc}`;
}
function normalizeInput(raw: string): string {
  let text = raw.trim();
  if (!text) return "syndicate://newtab/";
  text = text.replace(/^chrome:\/\//i, "syndicate://");
  if (/^(syndicate|chrome|https?|about):\/\//i.test(text)) return text;
  if (/^(about|file):/i.test(text)) return text;
  if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(text) || /^localhost(:\d+)?(\/.*)?$/i.test(text)) return "https://" + text;
  if (/^[\w-]+(:\d+)?\/.*/.test(text) && !/\s/.test(text)) return "https://" + text;
  return searchUrl(text);
}
function bootProxy(): Promise<void> {
  if (bootState === "ready") return Promise.resolve();
  if (bootPromise) return bootPromise;
  bootState = "booting";
  bootPromise = (async () => {
    try {
      const res = await fetch("/config.json", { cache: "no-store" });
      if (!res.ok) throw new Error("config failed: " + res.status);
      config = await res.json();
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sw = reg.active || navigator.serviceWorker.controller || reg.waiting;
      if (!sw) throw new Error("service worker not active");
      const transport = new EpoxyTransport({ wisp: config.wisp } as any);
      await (transport as any).init();
      const base = (defaultConfig as any) || (globalThis as any).$scramjet?.defaultConfig || {};
      const scramjetConfig = {
        ...base,
        siteFlags: {
          ...(base.siteFlags || {}),
          "discord\\.com": { allowInvalidJs: true, allowFailedIntercepts: true },
          "youtube\\.com": { encapsulateWorkers: true },
        },
      };
      controller = new Controller({
        serviceworker: sw as ServiceWorker,
        transport: transport as any,
        scramjetConfig: scramjetConfig as any,
        config: {
          prefix: config.prefix || "/~/sj/",
          codec: urlCodec,
          scramjetPath: config.scramjetPath || "/scramjet/scramjet.js",
          injectPath: config.injectPath || "/controller/controller.inject.js",
          wasmPath: config.wasmPath || "/scramjet/scramjet.wasm",
        } as any,
      });
      await controller.wait();
      sapphire = new Sapphire({ controller, host: sapphireHost() });
      await sapphire.init();
      sapphire.onChange(() => { renderPinned(); if (activeTab()?.url.startsWith("syndicate://extensions")) renderInternal(activeTab()); });
      bootState = "ready";
      renderPinned();
      if (activeTab()?.url.startsWith("syndicate://webstore")) renderInternal(activeTab());
    } catch (err) {
      console.error("[syndicate] proxy boot failed", err);
      bootState = "failed";
      bootPromise = null;
      throw err;
    }
  })();
  return bootPromise;
}
function tabInfo(tab: Tab) {
  return {
    id: tab.id, windowId: 1, url: tab.url, title: tab.title || tab.url,
    active: tab.id === activeId, favIconUrl: tab.favicon || "", status: tab.loaded ? "complete" : "loading",
  };
}
function sapphireHost() {
  return {
    ensureController: () => { bootProxy().catch(() => {}); },
    getActiveTabId: () => activeId,
    getTabId: (win: Window) => {
      for (const t of tabs) {
        if (t.iframe && (t.iframe.contentWindow === win || t.iframe.contentWindow === (win as any).parent)) return t.id;
      }
      return null;
    },
    getTab: (id: number) => { const t = tabs.find((x) => x.id === id); return t ? tabInfo(t) : null; },
    getAllTabs: () => tabs.map(tabInfo),
    getTabWindow: (id: number) => tabs.find((t) => t.id === id)?.iframe?.contentWindow ?? null,
    navigateTab: (id: number | null, url: string) => { if (id == null) newTab(url); else { const t = tabs.find((x) => x.id === id); if (t) navigate(t, url); } },
    createTab: (url: string, opts: { active: boolean; openerTabId?: number }) => {
      const t = newTab(url, { active: opts.active });
      return t.id;
    },
    closeTab: (id: number) => closeTab(id),
    reloadTab: (id: number) => { const t = tabs.find((x) => x.id === id); if (t) reload(t); },
    activateTab: (id: number) => selectTab(id),
    goBack: (id: number) => { const t = tabs.find((x) => x.id === id); if (t) go(t, -1); },
    goForward: (id: number) => { const t = tabs.find((x) => x.id === id); if (t) go(t, 1); },
  };
}
function resolveExtUrl(url: string) {
  try { return sapphire ? sapphire.resolveUrl(url) : url; } catch { return url; }
}
function newTab(url = "syndicate://newtab/", opts: { active?: boolean; openerTabId?: number } = {}): Tab {
  const id = nextTabId++;
  const pane = document.createElement("div");
  pane.className = "pane";
  pane.dataset.tab = String(id);
  viewport.appendChild(pane);
  const tab: Tab = {
    id, kind: isInternal(url) ? "internal" : "web", url, title: CHROME_PAGES[url] || "New Tab",
    hist: [url], idx: 0, pane, retries: 0, zoom: 100,
  };
  tabs.push(tab);
  renderTabs();
  if (opts.active !== false) selectTab(id);
  if (tab.kind === "internal") renderInternal(tab);
  else loadWeb(tab, url);
  return tab;
}
function closeTab(id: number) {
  const i = tabs.findIndex((t) => t.id === id);
  if (i < 0) return;
  const [tab] = tabs.splice(i, 1);
  tab.pane.remove();
  if (activeId === id) {
    const next = tabs[Math.min(i, tabs.length - 1)] || newTab();
    selectTab(next.id);
  }
  renderTabs();
  updateToolbar();
}
function selectTab(id: number) {
  if (!tabs.some((t) => t.id === id)) return;
  activeId = id;
  for (const t of tabs) t.pane.classList.toggle("active", t.id === id);
  renderTabs();
  updateToolbar();
  updateStar();
  closeExtPopup();
}
function renderTabs() {
  tabsEl.innerHTML = tabs.map((t) => {
    const fav = t.kind === "internal"
      ? ic(t.url.includes("settings") ? "settings" : t.url.includes("history") ? "history" : t.url.includes("bookmarks") ? "bookmark" : t.url.includes("extensions") || t.url.includes("webstore") ? "ext" : t.url.includes("apps") ? "apps" : t.url.includes("games") ? "games" : "search")
      : favImg(t.url);
    return `<div class="tab ${t.id === activeId ? "active" : ""}" data-id="${t.id}" role="tab" title="${esc(t.title)}">
      <span class="favicon">${fav}</span>
      <span class="title">${esc(t.title || displayUrl(t.url))}</span>
      <button class="tclose" data-close="${t.id}" aria-label="Close tab">${ic("close")}</button>
    </div>`;
  }).join("");
  const docTitle = activeId ? (activeTab()?.title || "New Tab") : "New Tab";
  document.title = docTitle + " - Syndicate";
}
tabsEl.addEventListener("click", (e) => {
  const close = (e.target as HTMLElement).closest("[data-close]") as HTMLElement | null;
  if (close) { e.stopPropagation(); closeTab(Number(close.dataset.close)); return; }
  const el = (e.target as HTMLElement).closest(".tab") as HTMLElement | null;
  if (el) selectTab(Number(el.dataset.id));
});
tabsEl.addEventListener("auxclick", (e) => {
  const el = (e.target as HTMLElement).closest(".tab") as HTMLElement | null;
  if (el && (e as MouseEvent).button === 1) closeTab(Number(el.dataset.id));
});
function loadWeb(tab: Tab, url: string) {
  tab.kind = "web";
  tab.url = url;
  tab.loaded = false;
  tab.retries = 0;
  tab.loadingSince = Date.now();
  tab.title = new URL(url).hostname.replace(/^www\./, "");
  tab.pane.innerHTML = "";
  const iframe = document.createElement("iframe");
  iframe.setAttribute("allow", "fullscreen; clipboard-read; clipboard-write; autoplay; camera; microphone; geolocation");
  iframe.setAttribute("allowfullscreen", "true");
  tab.pane.appendChild(iframe);
  tab.iframe = iframe;
  if (tab.zoom !== 100) (iframe.style as any).zoom = String(tab.zoom / 100);
  renderTabs();
  updateToolbar();
  bootProxy().then(() => {
    if (!controller || !sapphire) throw new Error("controller not ready");
    const frame = controller.createFrame(iframe, { plugins: [(sapphire as any).createPlugin(tab.id)] });
    tab.frame = frame;
    try {
      (frame as any).hooks?.init?.post?.tap?.(() => { if (tab.loadingSince) { tab.loaded = true; tab.retries = 0; } });
      (frame as any).hooks?.error?.tap?.((ctx: any) => showError(tab, "ERR_PROXY", ctx?.error || "The proxy could not load this page."));
    } catch (err) { console.warn("frame hook tap failed", err); }
    frame.go(url);
  }).catch((err) => {
    showError(tab, "ERR_PROXY_START", bootState === "failed" ? String(err?.message || err) : "The proxy is still starting. Reload in a moment.");
  });
}
function navigate(tab: Tab, input: string, opts: { pushHistory?: boolean; fromHistory?: boolean } = {}) {
  let url = normalizeInput(input);
  if (url.startsWith("chrome-extension://")) url = resolveExtUrl(url);
  closeExtPopup();
  if (opts.pushHistory !== false && !opts.fromHistory) {
    tab.hist = tab.hist.slice(0, tab.idx + 1);
    if (tab.hist[tab.idx] !== url) tab.hist.push(url);
    if (tab.hist.length > 100) tab.hist.shift();
    tab.idx = tab.hist.length - 1;
  }
  if (isInternal(url)) {
    tab.kind = "internal";
    tab.url = url;
    tab.title = CHROME_PAGES[url] || CHROME_PAGES[url.replace(/\/$/, "")] || "Syndicate";
    tab.loaded = true;
    tab.loadingSince = undefined;
    if (tab.iframe) { tab.iframe.remove(); tab.iframe = undefined; tab.frame = undefined; }
    renderTabs();
    renderInternal(tab);
  } else {
    loadWeb(tab, url);
    if (/^https?:/i.test(url)) recordHistory(url, tab.title);
  }
  if (tab.id === activeId) { updateToolbar(); updateStar(); }
  const u = $("#urlbar") as HTMLInputElement;
  if (tab.id === activeId) u.value = displayUrl(tab.url);
}
function reload(tab: Tab) {
  if (tab.kind === "internal") { renderInternal(tab); return; }
  if (tab.frame) { tab.loaded = false; tab.retries = 0; tab.loadingSince = Date.now(); (tab.frame as any).reload(); }
  else navigate(tab, tab.url, { pushHistory: false });
}
function go(tab: Tab, dir: number) {
  const i = tab.idx + dir;
  if (i < 0 || i >= tab.hist.length) return;
  tab.idx = i;
  navigate(tab, tab.hist[i], { pushHistory: false, fromHistory: true });
}
function recordHistory(url: string, title: string) {
  if (!/^https?:/i.test(url)) return;
  historyItems = historyItems.filter((h) => h.url !== url);
  historyItems.unshift({ url, title: title || url, time: Date.now() });
  saveHistory();
}
function showError(tab: Tab, code: string, detail: string) {
  if (tab.kind !== "web") return;
  tab.loadingSince = undefined;
  tab.loaded = true;
  tab.title = "Problem loading page";
  const page = document.createElement("div");
  page.className = "page errpage";
  page.innerHTML = `<div class="emo">:(</div><h2>This page isn&#39;t working</h2>
    <p>${esc(detail || "The page could not be loaded through the proxy.")}</p>
    <code>${esc(code)}</code>
    <div class="err-actions"><button class="btn primary" data-act="reload">Reload</button><button class="btn plain" data-act="back">Back</button></div>`;
  page.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
    if (!b) return;
    if (b.dataset.act === "reload") navigate(tab, tab.url, { pushHistory: false });
    if (b.dataset.act === "back") go(tab, -1);
  });
  tab.pane.innerHTML = "";
  tab.pane.appendChild(page);
  tab.iframe = undefined; tab.frame = undefined;
  renderTabs(); updateToolbar();
}
function readFrame(tab: Tab) {
  try {
    const win = tab.iframe?.contentWindow as any;
    if (!win) return;
    const href: string = win.location.href || "";
    const prefixPath = (config.prefix || "/~/sj/").replace(/^https?:\/\/[^/]+/, "");
    const i = href.indexOf(prefixPath);
    if (i >= 0) {
      const rest = href.slice(i + prefixPath.length).replace(/^https?:\/\//, "").split(/[?#]/)[0];
      try {
        const decoded = urlCodec.decode(decodeURIComponent(rest));
        if (/^https?:\/\//.test(decoded) || decoded.startsWith("chrome-extension://")) {
          if (decoded !== tab.url) {
            if (tab.url !== "about:blank" && tab.idx >= 0) {
              const hist = tab.hist;
              if (hist[tab.idx] !== decoded) {
                hist.splice(tab.idx + 1);
                hist.push(decoded);
                if (hist.length > 100) hist.shift();
                tab.idx = hist.length - 1;
                recordHistory(decoded, decoded);
              }
            }
            tab.url = decoded;
            if (tab.id === activeId) { const u = $("#urlbar") as HTMLInputElement; if (document.activeElement !== u) u.value = displayUrl(decoded); updateStar(); renderTabs(); }
          }
          tab.loaded = true;
          tab.retries = 0;
        }
      } catch {}
    }
    const doc = tab.iframe?.contentDocument;
    const title = doc?.title;
    if (title && title !== tab.title) { tab.title = title; renderTabs(); if (tab.id === activeId) document.title = title + " - Syndicate"; }
    if (tab.iframe && doc) tab.loaded = true;
  } catch {}
}
window.setInterval(() => {
  for (const t of tabs) {
    if (t.kind !== "web" || !t.iframe) continue;
    readFrame(t);
    if (!t.loaded && t.loadingSince) {
      const waited = Date.now() - t.loadingSince;
      const limit = 12000 + t.retries * 4000;
      if (waited > limit) {
        if (t.retries < 2 && t.frame) {
          t.retries += 1;
          t.loadingSince = Date.now();
          toast(`Page is slow. Retrying automatically (${t.retries}/2)…`);
          try { (t.frame as any).reload(); } catch { try { (t.frame as any).go(t.url); } catch {} }
        } else {
          showError(t, "ERR_TIMED_OUT", "This page took too long to load, even after automatic retries.");
        }
      }
    }
  }
}, 350);
const urlbar = $("#urlbar") as HTMLInputElement;
function updateToolbar() {
  const tab = activeTab();
  if (!tab) return;
  const u = $("#urlbar") as HTMLInputElement;
  if (document.activeElement !== u) u.value = displayUrl(tab.url);
  ($("#btn-back") as HTMLButtonElement).disabled = tab.idx <= 0;
  ($("#btn-forward") as HTMLButtonElement).disabled = tab.idx >= tab.hist.length - 1;
  $("#btn-home").style.display = "";
}
function updateStar() {
  const tab = activeTab();
  const on = !!tab && bookmarks.some((b) => b.url === tab.url);
  const btn = $("#btn-star");
  btn.classList.toggle("on", on);
  btn.innerHTML = ic(on ? "star" : "star-o");
  btn.title = on ? "Edit bookmark" : "Bookmark this tab";
  const p = $("#btn-profile");
  if (p) p.title = profileName() ? `Syndicate profile: ${profileName()}` : "Syndicate profile";
}
urlbar.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    const tab = activeTab();
    const val = urlbar.value.trim();
    urlbar.blur();
    navigate(tab, val);
  } else if (e.key === "Escape") {
    urlbar.value = displayUrl(activeTab().url);
    urlbar.blur();
  }
});
urlbar.addEventListener("focus", () => urlbar.select());
$("#btn-back").addEventListener("click", () => go(activeTab(), -1));
$("#btn-forward").addEventListener("click", () => go(activeTab(), 1));
$("#btn-reload").addEventListener("click", () => reload(activeTab()));
$("#btn-home").addEventListener("click", () => navigate(activeTab(), settings.homepage || "syndicate://newtab/"));
$("#newtab").addEventListener("click", () => newTab());
$("#btn-star").addEventListener("click", toggleBookmark);
$("#btn-ext").addEventListener("click", () => navigate(activeTab(), "syndicate://extensions"));
$("#pinned-exts").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("[data-pin-popup]") as HTMLElement | null;
  if (b) void openExtPopup(b.dataset.pinPopup!);
});
$("#btn-profile").addEventListener("click", () => openProfileMenu());
$("#btn-menu").addEventListener("click", (e) => { e.stopPropagation(); toggleMenu(); });
document.addEventListener("click", (e) => {
  const menu = $("#menu");
  if (!menu.hidden && !(e.target as HTMLElement).closest("#menu") && !(e.target as HTMLElement).closest("#btn-menu")) menu.hidden = true;
  if (extPopup && !(e.target as HTMLElement).closest("#ext-popup") && !(e.target as HTMLElement).closest("[data-extpopup]")) closeExtPopup();
});
function toggleMenu() {
  const menu = $("#menu");
  menu.hidden = !menu.hidden;
  $("#zoom-val").textContent = activeTab().zoom + "%";
}
$("#menu").addEventListener("click", (e) => {
  const zoom = (e.target as HTMLElement).closest("[data-zoom]") as HTMLElement | null;
  if (zoom) {
    const t = activeTab();
    t.zoom = Math.min(200, Math.max(50, t.zoom + (zoom.dataset.zoom === "+" ? 10 : -10)));
    if (t.iframe) (t.iframe.style as any).zoom = String(t.zoom / 100);
    $("#zoom-val").textContent = t.zoom + "%";
    return;
  }
  const mi = (e.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
  if (!mi) return;
  $("#menu").hidden = true;
  const act = mi.dataset.act;
  if (act === "newtab") newTab();
  else if (act === "new-window") window.open(location.href, "_blank", "noopener");
  else if (act === "history") navigate(activeTab(), "syndicate://history");
  else if (act === "bookmarks") navigate(activeTab(), "syndicate://bookmarks");
  else if (act === "extensions") navigate(activeTab(), "syndicate://extensions");
  else if (act === "webstore") navigate(activeTab(), "syndicate://webstore");
  else if (act === "settings") navigate(activeTab(), "syndicate://settings");
});
function toggleBookmark() {
  const tab = activeTab();
  if (!tab) return;
  const existing = bookmarks.find((b) => b.url === tab.url);
  if (existing) {
    bookmarks = bookmarks.filter((b) => b.id !== existing.id);
    toast("Bookmark removed");
  } else if (/^https?:/i.test(tab.url)) {
    bookmarks.unshift({ id: uid(), title: tab.title || tab.url, url: tab.url, added: Date.now() });
    toast("Bookmark added");
  } else {
    toast("Only web pages can be bookmarked");
    return;
  }
  saveBookmarks();
  renderBookmarksBar();
  updateStar();
  if (activeTab().url.startsWith("syndicate://bookmarks")) renderInternal(activeTab());
}
function bookmarkTitle(b: Bookmark) {
  return b.title || b.url;
}
function renderBookmarksBar() {
  const bar = $("#bookmarks-bar");
  if (!settings.bookmarksBar) { bar.style.display = "none"; bar.innerHTML = ""; return; }
  bar.style.display = "";
  const items = bookmarks.map((b) => `<button class="bm" data-bm="${b.id}" title="${esc(b.title)}\n${esc(b.url)}"><span class="bfav">${favImg(b.url)}</span><span class="bl">${esc(bookmarkTitle(b))}</span></button>`).join("");
  const all = `<button class="bm bm-all" data-act="all-bookmarks">${ic("bookmark", "ic")}<span class="bl">All bookmarks</span></button>`;
  bar.innerHTML = items + (items ? `<span class="bm-sep"></span>` : "") + all;
}
$("#bookmarks-bar").addEventListener("click", (e) => {
  const bm = (e.target as HTMLElement).closest("[data-bm]") as HTMLElement | null;
  if (bm) {
    const b = bookmarks.find((x) => x.id === bm.dataset.bm);
    if (b) navigate(activeTab(), b.url);
    return;
  }
  if ((e.target as HTMLElement).closest('[data-act="all-bookmarks"]')) navigate(activeTab(), "syndicate://bookmarks");
});
function renderInternal(tab: Tab) {
  tab.pane.innerHTML = "";
  const page = document.createElement("div");
  page.className = "page";
  const url = tab.url.replace(/\/$/, "");
  if (url === "syndicate://bookmarks") page.appendChild(pageBookmarks());
  else if (url === "syndicate://history") page.appendChild(pageHistory());
  else if (url === "syndicate://settings") page.appendChild(pageSettings());
  else if (url === "syndicate://extensions") page.appendChild(pageExtensions());
  else if (url === "syndicate://webstore") page.appendChild(pageWebstore());
  else if (url === "syndicate://apps" || url === "syndicate://games") page.appendChild(pageApps(url));
  else page.appendChild(pageNewTab());
  tab.pane.appendChild(page);
}
function pageNewTab(): HTMLElement {
  const el = document.createElement("div");
  el.className = "ntp";
  const shortcuts = [
    { label: "Bookmarks", icon: "bookmark", url: "syndicate://bookmarks" },
    { label: "History", icon: "history", url: "syndicate://history" },
    { label: "Extensions", icon: "ext", url: "syndicate://extensions" },
    { label: "Settings", icon: "settings", url: "syndicate://settings" },
    { label: "Apps", icon: "apps", url: "syndicate://apps" },
    { label: "Games", icon: "games", url: "syndicate://games" },
  ];
  el.innerHTML = `<div class="ntp-logo"><span class="mark"><i></i></span>Syndicate</div>
    <div class="ntp-search">${ic("search")}<input type="text" placeholder="Search the web" aria-label="Search"></div>
    <div class="ntp-shortcuts">${shortcuts.map((s) => `<button class="shortcut" data-url="${s.url}"><span class="sc-ic">${ic(s.icon)}</span>${s.label}</button>`).join("")}</div>
    <div class="ntp-foot">Ungoogled Chromium style · Scramjet 2.1 · Sapphire</div>`;
  el.querySelector("input")!.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const v = (e.target as HTMLInputElement).value; if (v.trim()) navigate(activeTab(), v); }
  });
  el.querySelectorAll(".shortcut").forEach((b) => b.addEventListener("click", () => navigate(activeTab(), (b as HTMLElement).dataset.url!)));
  return el;
}
const APPS = [
  { name: "Excalidraw", url: "https://excalidraw.com/", desc: "Hand-drawn whiteboard and diagrams." },
  { name: "Photopea", url: "https://www.photopea.com/", desc: "Image editor in the browser." },
  { name: "Figma", url: "https://www.figma.com/", desc: "Design and prototype together." },
  { name: "Canva", url: "https://www.canva.com/", desc: "Posters, slides and graphics." },
  { name: "Google Docs", url: "https://docs.google.com/", desc: "Documents in the browser." },
  { name: "Google Sheets", url: "https://sheets.google.com/", desc: "Spreadsheets in the browser." },
  { name: "Tldraw", url: "https://www.tldraw.com/", desc: "Quick shared whiteboard." },
  { name: "Notion", url: "https://www.notion.so/", desc: "Notes and planning." },
];
const GAMES = [
  { name: "2048", url: "https://play2048.co/", desc: "Join the tiles and reach 2048." },
  { name: "Minesweeper", url: "https://minesweeper.online/", desc: "Classic puzzle with flags and numbers." },
  { name: "Chess", url: "https://www.chess.com/play/online", desc: "Play chess against people or bots." },
  { name: "Sudoku", url: "https://sudoku.com/", desc: "Number puzzle for every day." },
  { name: "Krunker", url: "https://krunker.io/", desc: "Fast browser shooter." },
  { name: "Agar.io", url: "https://agar.io/", desc: "Grow your cell and eat the rest." },
  { name: "Slither.io", url: "https://slither.io/", desc: "Multiplayer snake game." },
  { name: "Wordle", url: "https://www.nytimes.com/games/wordle/index.html", desc: "Guess the word of the day." },
];
function pageApps(url: string): HTMLElement {
  const el = document.createElement("div");
  el.className = "cp";
  const games = url === "syndicate://games";
  const title = games ? "Games" : "Apps";
  const list = games ? GAMES : APPS;
  el.innerHTML = `<div class="cp-head"><h1>${title}</h1></div>
    <div class="app-grid">${list.map((a) => `<button class="app-card" data-url="${esc(a.url)}"><span class="favicon">${favImg(a.url)}</span><span class="app-text"><span class="app-name">${esc(a.name)}</span><span class="app-desc">${esc(a.desc)}</span></span></button>`).join("")}</div>`;
  el.addEventListener("click", (e) => {
    const card = (e.target as HTMLElement).closest("[data-url]") as HTMLElement | null;
    if (card) navigate(activeTab(), card.dataset.url!);
  });
  return el;
}
type StoreExt = { id: string; name: string; author: string; desc: string; category: string; icon: string; mv: 2 | 3 };
const WEBSTORE: StoreExt[] = [
  { id: "eimadpbcbfnmbkopoojfekhnkhdbieeh", name: "Dark Reader", author: "Dark Reader Ltd", desc: "Dark mode for every website, generated on the fly.", category: "Appearance", icon: "🌙", mv: 3 },
  { id: "clngdbkpkpeebahjckkjfobafhncgmne", name: "Stylus", author: "Stylus", desc: "Apply custom CSS themes and userstyles to any site.", category: "Appearance", icon: "🎨", mv: 3 },
  { id: "dhdgffkkebhmkfjojejmpbldmpobfkfo", name: "Tampermonkey", author: "Jan Biniok", desc: "Run userscripts to customise how pages look and behave.", category: "Productivity", icon: "🐵", mv: 3 },
  { id: "nffaoalbilbmmfgbnbgppjihopabppdk", name: "Video Speed Controller", author: "github.com/igrigorik", desc: "Speed up, slow down, and skip through any HTML5 video.", category: "Media", icon: "⏩", mv: 2 },
  { id: "ddkjiahejlhfcafbddmgiahcphecmpfh", name: "uBlock Origin Lite", author: "Raymond Hill", desc: "MV3 content blocker with a lighter, declarative ruleset.", category: "Privacy", icon: "🛡️", mv: 3 },
  { id: "bhlhnicpbhignbdhedgjhgdocnmhomnp", name: "ColorZilla", author: "colorzilla.com", desc: "Eyedropper, color picker, and gradient generator for the web.", category: "Developer", icon: "💧", mv: 3 },
];
const storeBusy = new Set<string>();
function storeInstalled(ext: StoreExt): any | null {
  if (!sapphire) return null;
  const list: any[] = sapphire.getInstalledExtensions() as any[];
  return list.find((e) => e.id === ext.id || (e.name && e.name.toLowerCase() === ext.name.toLowerCase())) || null;
}
async function storeInstall(ext: StoreExt) {
  if (storeBusy.has(ext.id)) return;
  storeBusy.add(ext.id);
  if (activeTab().url.startsWith("syndicate://webstore")) renderInternal(activeTab());
  try {
    await bootProxy();
    if (!sapphire) throw new Error("Sapphire is not ready");
    const res = await fetch("/api/crx/" + ext.id, { cache: "no-store" });
    if (!res.ok) throw new Error("Web Store download failed (" + res.status + ")");
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 1000) throw new Error("Web Store returned an empty file");
    const outcome = (await Promise.race([
      sapphire.installExtension(buf, ext.id + ".crx").then((id) => ({ id }), (error) => ({ error })),
      new Promise((resolve) => setTimeout(() => resolve({ timeout: true }), 9000)),
    ])) as any;
    if (outcome.error) throw outcome.error;
    if (!outcome.id && !storeInstalled(ext)) throw new Error("extension did not register");
    toast(ext.name + " added to Syndicate");
  } catch (err: any) {
    toast("Could not add " + ext.name + ": " + (err?.message || err), 4200);
  } finally {
    storeBusy.delete(ext.id);
    if (activeTab().url.startsWith("syndicate://webstore")) renderInternal(activeTab());
  }
}
async function storeRemove(ext: StoreExt) {
  const inst = storeInstalled(ext);
  if (!inst || !sapphire) return;
  try { await sapphire.uninstallExtension(inst.id); toast(ext.name + " removed"); } catch (err: any) { toast(String(err?.message || err)); }
  if (activeTab().url.startsWith("syndicate://webstore")) renderInternal(activeTab());
}
type WebStoreResult = StoreExt & { icon?: string };
let wsResults: WebStoreResult[] = WEBSTORE;
async function webstoreSearch(q: string): Promise<WebStoreResult[]> {
  const res = await fetch("/api/store/search?q=" + encodeURIComponent(q), { cache: "no-store" });
  if (!res.ok) throw new Error("search failed (" + res.status + ")");
  const data = await res.json();
  return Array.isArray(data.results) ? data.results : [];
}
function pageWebstore(): HTMLElement {
  const el = document.createElement("div");
  el.className = "cp ws";
  el.innerHTML = `<div class="ws-bar"><div class="searchbox ws-search">${ic("search")}<input type="search" placeholder="Search the Chrome Web Store" aria-label="Search the Chrome Web Store"></div>
      <div class="ws-cats"><span class="ws-live">Live results from chromewebstore.google.com</span></div></div>
    <div class="ws-install"><div class="searchbox ws-search">${ic("ext")}<input type="text" class="ws-id" placeholder="Paste a Chrome Web Store link or extension ID" aria-label="Chrome Web Store link or extension ID"></div><button class="btn primary" data-install-id>Install to Syndicate</button></div>
    <div class="ws-grid" id="ws-grid"></div>
    <p class="ws-note">Search uses the official Chrome Web Store and each card shows the extension's own icon. You can also load any .zip or .crx from <button class="btn" data-act="extensions">syndicate://extensions</button>.</p>`;
  const grid = $(".ws-grid", el);
  let results: WebStoreResult[] = wsResults;
  let seq = 0;
  const draw = () => {
    grid.innerHTML = results.map((e) => {
      const inst = storeInstalled(e);
      const busy = storeBusy.has(e.id);
      const action = inst
        ? `<button class="btn plain" data-rm="${e.id}">Remove</button>`
        : `<button class="btn primary ws-add" data-add="${e.id}" ${busy ? "disabled" : ""}>${busy ? "Adding…" : "Install to Syndicate"}</button>`;
      const icon = e.icon || "/api/store/icon/" + e.id;
      return `<div class="ws-card">
        <div class="ws-icon" aria-hidden="true"><img src="${esc(icon)}" alt="" loading="lazy" onerror="this.src='/api/store/icon/${e.id}'"></div>
        <div class="ws-name">${esc(e.name)}</div>
        <div class="ws-author">${esc(e.author || "Chrome Web Store")}</div>
        <div class="ws-meta">${esc(e.category || "Chrome Web Store")}</div>
        <div class="ws-desc">${esc(e.desc || "")}</div>
        <div class="ws-actions">${action}</div>
      </div>`;
    }).join("") || `<div class="empty">No extensions match that search.</div>`;
  };
  draw();
  let timer = 0;
  const input = el.querySelector("input[type=search]") as HTMLInputElement;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim();
    timer = window.setTimeout(async () => {
      const my = ++seq;
      if (!q) { results = WEBSTORE; wsResults = results; draw(); return; }
      grid.innerHTML = `<div class="empty">Searching the Chrome Web Store…</div>`;
      try {
        const found = await webstoreSearch(q);
        if (my !== seq) return;
        results = found; wsResults = found; draw();
      } catch (err: any) {
        if (my !== seq) return;
        grid.innerHTML = `<div class="empty">Search failed: ${esc(String(err?.message || err))}</div>`;
      }
    }, 300);
  });
  el.addEventListener("click", (ev) => {
    const add = (ev.target as HTMLElement).closest("[data-add]") as HTMLElement | null;
    if (add) { const ext = results.find((e) => e.id === add.dataset.add); if (ext) void storeInstall(ext); return; }
    const rm = (ev.target as HTMLElement).closest("[data-rm]") as HTMLElement | null;
    if (rm) { const ext = results.find((e) => e.id === rm.dataset.rm) || WEBSTORE.find((e) => e.id === rm.dataset.rm); if (ext) void storeRemove(ext); return; }
    if ((ev.target as HTMLElement).closest('[data-act="extensions"]')) navigate(activeTab(), "syndicate://extensions");
  });
  el.querySelector("[data-install-id]")?.addEventListener("click", () => {
    const raw = (el.querySelector(".ws-id") as HTMLInputElement).value;
    const m = raw.match(/[a-p]{32}/);
    if (!m) { toast("Paste a Chrome Web Store link or a 32-letter extension ID"); return; }
    void storeInstall({ id: m[0], name: "Extension " + m[0].slice(0, 6), author: "Chrome Web Store", desc: "Installed from the official Chrome Web Store.", category: "Web Store", icon: "🧩", mv: 3 });
  });
  return el;
}
function pinnedIds(): string[] { return store.get<string[]>("pinnedExts", []); }
function togglePin(id: string) {
  const cur = pinnedIds();
  store.set("pinnedExts", cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  renderPinned();
  if (activeTab().url.startsWith("syndicate://extensions")) renderInternal(activeTab());
}
function renderPinned() {
  const host = $("#pinned-exts");
  if (!host) return;
  const list: any[] = sapphire ? (sapphire.getInstalledExtensions() as any[]) : [];
  const pinned = pinnedIds().filter((id) => list.some((e) => e.id === id && e.enabled !== false));
  host.innerHTML = pinned.map((id) => {
    const e = list.find((x) => x.id === id);
    const icon = e.iconUrl || "/api/store/icon/" + id;
    return `<button class="tb ext-pin" data-pin-popup="${esc(id)}" title="${esc(e.title || e.name || id)}"><img src="${esc(icon)}" alt="" onerror="this.remove()"></button>`;
  }).join("");
}
function pageBookmarks(): HTMLElement {
  const el = document.createElement("div");
  el.className = "cp";
  const list = bookmarks.length
    ? bookmarks.map((b) => `<div class="row"><span>${favImg(b.url)}</span><div class="rtext"><div class="rname">${esc(b.title)}</div><div class="rdesc">${esc(b.url)}</div></div>
        <button class="btn" data-open="${b.id}">Open</button><button class="btn plain" data-del="${b.id}" title="Delete">${ic("delete")}</button></div>`).join("")
    : `<div class="empty">Bookmarks you add with the star appear here.</div>`;
  el.innerHTML = `<div class="cp-head"><h1>Bookmarks</h1></div><div class="card">${list}</div>`;
  el.addEventListener("click", (e) => {
    const open = (e.target as HTMLElement).closest("[data-open]") as HTMLElement | null;
    if (open) { const b = bookmarks.find((x) => x.id === open.dataset.open); if (b) navigate(activeTab(), b.url); return; }
    const del = (e.target as HTMLElement).closest("[data-del]") as HTMLElement | null;
    if (del) { bookmarks = bookmarks.filter((x) => x.id !== del.dataset.del); saveBookmarks(); renderBookmarksBar(); updateStar(); renderInternal(activeTab()); }
  });
  return el;
}
function pageHistory(): HTMLElement {
  const el = document.createElement("div");
  el.className = "cp";
  el.innerHTML = `<div class="cp-head"><h1>History</h1><button class="btn" data-clear>Clear browsing data</button></div>
    <div class="searchbox">${ic("search")}<input type="search" placeholder="Search history" aria-label="Search history"></div>
    <div id="hist-list"></div>`;
  const draw = (filter: string) => {
    const list = $("#hist-list", el);
    const items = historyItems.filter((h) => !filter || h.url.toLowerCase().includes(filter) || h.title.toLowerCase().includes(filter));
    if (!items.length) { list.innerHTML = `<div class="empty">No history yet.</div>`; return; }
    const groups = new Map<string, HistoryItem[]>();
    for (const h of items) {
      const k = new Date(h.time).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(h);
    }
    list.innerHTML = Array.from(groups).map(([date, rows]) => `<div class="list-date">${esc(date)}</div><div class="card">${rows.map((h) => {
      const time = new Date(h.time).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
      return `<div class="row"><span>${ic("history")}</span><div class="rtext"><div class="rname">${esc(h.title)}</div><div class="rdesc">${esc(h.url)} · ${time}</div></div>
        <button class="btn" data-open="${esc(h.url)}">Open</button><button class="btn plain" data-rm="${h.time}">${ic("delete")}</button></div>`;
    }).join("")}</div>`).join("");
  };
  draw("");
  $("input", el).addEventListener("input", (e) => draw((e.target as HTMLInputElement).value.toLowerCase()));
  el.addEventListener("click", (e) => {
    const open = (e.target as HTMLElement).closest("[data-open]") as HTMLElement | null;
    if (open) { navigate(activeTab(), open.dataset.open!); return; }
    const rm = (e.target as HTMLElement).closest("[data-rm]") as HTMLElement | null;
    if (rm) { historyItems = historyItems.filter((x) => x.time !== Number(rm.dataset.rm)); saveHistory(); draw(($("input", el) as HTMLInputElement).value.toLowerCase()); return; }
    if ((e.target as HTMLElement).closest("[data-clear]")) { historyItems = []; saveHistory(); draw(""); toast("Browsing data cleared"); }
  });
  return el;
}
function profileName() { return store.get<string>("profileName", ""); }
function pageSettings(): HTMLElement {
  const el = document.createElement("div");
  el.className = "cp";
  el.innerHTML = `<div class="cp-head"><h1>Settings</h1></div>
    <div class="cp-sub">Appearance</div>
    <div class="card"><div class="row"><div class="rtext"><div class="rname">Theme</div><div class="rdesc">System follows your OS light/dark setting automatically.</div></div></div>
      <div class="theme-grid">
        <button class="theme-card ${settings.theme === "system" ? "on" : ""}" data-theme="system"><div class="pv ${mq.matches ? "dark" : "light"}"><i></i><b></b></div>System</button>
        <button class="theme-card ${settings.theme === "light" ? "on" : ""}" data-theme="light"><div class="pv light"><i></i><b></b></div>Light</button>
        <button class="theme-card ${settings.theme === "dark" ? "on" : ""}" data-theme="dark"><div class="pv dark"><i></i><b></b></div>Dark</button>
      </div></div>
    <div class="card"><div class="row"><div class="rtext"><div class="rname">Show bookmarks bar</div></div><input type="checkbox" data-set="bookmarksBar" ${settings.bookmarksBar ? "checked" : ""}></div></div>
    <div class="cp-sub">Search engine</div>
    <div class="card"><div class="row"><div class="rtext"><div class="rname">Search engine used in the address bar</div></div>
      <select class="select" data-set="search">
        <option value="ddg" ${settings.search === "ddg" ? "selected" : ""}>DuckDuckGo</option>
        <option value="google" ${settings.search === "google" ? "selected" : ""}>Google</option>
        <option value="bing" ${settings.search === "bing" ? "selected" : ""}>Bing</option>
      </select></div></div>
    <div class="cp-sub">You and Syndicate</div>
    <div class="card"><div class="row"><div class="rtext"><div class="rname">Profile name</div><div class="rdesc">A local name shown on the profile button. Full Syndicate accounts come in a later slice.</div></div>
      <input class="select" data-set="profileName" placeholder="Profile" value="${esc(profileName())}"></div></div>
    <div class="cp-sub">System</div>
    <div class="card"><div class="row"><div class="rtext"><div class="rname">Proxy engine</div><div class="rdesc">Scramjet ${esc((defaultConfig as any)?.version || "2.1.0")} · Epoxy transport · Wisp ${esc(config.wisp || "")} · state: ${bootState}</div></div>
      <button class="btn" data-act="test">Check proxy</button></div>
      <div class="row"><div class="rtext"><div class="rname">Reset Syndicate</div><div class="rdesc">Clears bookmarks, history and settings on this browser.</div></div><button class="btn" data-act="reset">Reset</button></div></div>`;
  el.addEventListener("click", (e) => {
    const th = (e.target as HTMLElement).closest("[data-theme]") as HTMLElement | null;
    if (th) { settings.theme = th.dataset.theme as Settings["theme"]; saveSettings(); applyTheme(); renderInternal(activeTab()); return; }
    if ((e.target as HTMLElement).closest('[data-act="test"]')) {
      toast(bootState === "ready" ? "Proxy is ready" : bootState === "failed" ? "Proxy failed to start" : "Proxy is starting…");
      bootProxy().then(() => toast("Proxy is ready")).catch((err) => toast("Proxy failed: " + (err?.message || err)));
      return;
    }
    if ((e.target as HTMLElement).closest('[data-act="reset"]')) {
      localStorage.clear(); location.reload();
    }
  });
  el.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.set === "bookmarksBar") { settings.bookmarksBar = t.checked; saveSettings(); renderBookmarksBar(); }
    if (t.dataset.set === "search") { settings.search = t.value as Settings["search"]; saveSettings(); }
    if (t.dataset.set === "profileName") { store.set("profileName", t.value.trim()); updateStar(); toast("Profile name saved"); }
  });
  return el;
}
function pageExtensions(): HTMLElement {
  const el = document.createElement("div");
  el.className = "cp";
  const installed = sapphire ? sapphire.getInstalledExtensions() : [];
  const rows = installed.map((ext: any) => `<div class="row">
      ${ext.iconUrl ? `<img class="ext-icon" src="${esc(ext.iconUrl)}" alt="">` : `<span class="favicon">${ic("ext")}</span>`}
      <div class="rtext"><div class="rname">${esc(ext.name || ext.id)}</div><div class="rdesc">${esc(ext.id)} · ${ext.enabled === false ? "Off" : "On"}${ext.version ? " · v" + esc(ext.version) : ""}</div></div>
      <button class="btn" data-popup="${ext.id}" ${ext.enabled === false ? "disabled" : ""}>Open popup</button>
      <button class="btn plain" data-pin="${ext.id}" title="Pin to toolbar">${pinnedIds().includes(ext.id) ? "Unpin" : "Pin"}</button>
      <button class="btn plain" data-toggle="${ext.id}" data-on="${ext.enabled === false ? "0" : "1"}">${ext.enabled === false ? "Enable" : "Disable"}</button>
      <button class="btn plain" data-remove="${ext.id}" title="Remove">${ic("delete")}</button>
    </div>`).join("");
  el.innerHTML = `<div class="cp-head"><h1>Extensions</h1>
      <button class="btn" data-act="store">${ic("ext")}Open Chrome Web Store</button>
      <label class="btn primary">Load unpacked<input type="file" accept=".zip,.crx" hidden></label></div>
    <div class="card"><div class="row"><div class="rtext"><div class="rname">Developer mode</div><div class="rdesc">Extensions run through Sapphire (${sapphire ? "ready" : bootState}). Load a .zip or .crx file from this computer.</div></div></div></div>
    <div class="card">${rows || `<div class="empty">No extensions installed yet.<br>Open the Chrome Web Store to add one.</div>`}</div>`;
  const file = $('input[type="file"]', el) as HTMLInputElement;
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      await bootProxy();
      if (!sapphire) throw new Error("Sapphire is not ready");
      const id = await sapphire.installExtension(await f.arrayBuffer(), f.name);
      toast("Extension installed: " + id);
      renderInternal(activeTab());
    } catch (err: any) { toast("Install failed: " + (err?.message || err), 4000); }
  });
  el.addEventListener("click", async (e) => {
    if ((e.target as HTMLElement).closest('[data-act="store"]')) { navigate(activeTab(), "syndicate://webstore"); return; }
    const pin = (e.target as HTMLElement).closest("[data-pin]") as HTMLElement | null;
    if (pin) { togglePin(pin.dataset.pin!); return; }
    const pop = (e.target as HTMLElement).closest("[data-popup]") as HTMLElement | null;
    if (pop) { await openExtPopup(pop.dataset.popup!); return; }
    const tg = (e.target as HTMLElement).closest("[data-toggle]") as HTMLElement | null;
    if (tg) { try { await sapphire?.setExtensionEnabled(tg.dataset.toggle!, tg.dataset.on !== "1"); } catch (err: any) { toast(String(err?.message || err)); } renderInternal(activeTab()); return; }
    const rm = (e.target as HTMLElement).closest("[data-remove]") as HTMLElement | null;
    if (rm) { try { await sapphire?.uninstallExtension(rm.dataset.remove!); toast("Extension removed"); } catch (err: any) { toast(String(err?.message || err)); } renderInternal(activeTab()); }
  });
  return el;
}
async function openExtPopup(extId: string) {
  await bootProxy();
  if (!sapphire || !controller) return;
  closeExtPopup();
  const el = document.createElement("div");
  el.id = "ext-popup";
  el.innerHTML = `<iframe></iframe>`;
  document.body.appendChild(el);
  const frame = el.querySelector("iframe") as HTMLIFrameElement;
  extPopup = { el, frame, extId };
  try {
    const path = (sapphire as any).getExtensionPopupPage?.(extId);
    if (path) {
      el.style.display = "none";
      const opened = await (sapphire as any).mountExtensionPopup(frame, extId, activeId);
      if (!opened) throw new Error("no popup");
      el.style.display = "";
    } else {
      const url = (sapphire as any).resolveUrl(`chrome-extension://${extId}/popup.html`);
      const f = controller.createFrame(frame, { plugins: [(sapphire as any).createPlugin(null, { kind: "popup" })] });
      f.go(url);
    }
  } catch (err: any) {
    toast("Could not open popup: " + (err?.message || err));
    closeExtPopup();
  }
}
function closeExtPopup() {
  if (!extPopup) return;
  try { (sapphire as any)?.unmountExtensionPopup?.(extPopup.frame); } catch {}
  extPopup.el.remove();
  extPopup = null;
}
function openProfileMenu() {
  const cur = profileName();
  const next = window.prompt("Syndicate profile name", cur || "");
  if (next === null) return;
  store.set("profileName", next.trim());
  updateStar();
  toast(next.trim() ? "Profile: " + next.trim() : "Profile name cleared");
}
document.addEventListener("keydown", (e) => {
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === "t") { e.preventDefault(); newTab(); }
  else if (ctrl && e.key.toLowerCase() === "w") { e.preventDefault(); closeTab(activeId); }
  else if (ctrl && e.key.toLowerCase() === "l") { e.preventDefault(); urlbar.focus(); urlbar.select(); }
  else if (ctrl && e.key.toLowerCase() === "d") { e.preventDefault(); toggleBookmark(); }
  else if (ctrl && e.key.toLowerCase() === "r") { e.preventDefault(); reload(activeTab()); }
  else if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); go(activeTab(), -1); }
  else if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); go(activeTab(), 1); }
  else if (e.key === "F5") { e.preventDefault(); reload(activeTab()); }
});
settings.homepage = settings.homepage || "syndicate://newtab/";
renderBookmarksBar();
renderPinned();
newTab("syndicate://newtab/");
bootProxy().catch((err) => console.error("[syndicate] background boot failed:", err));
