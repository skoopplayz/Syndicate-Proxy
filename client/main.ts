// Syndicate Proxy browser client: Chromium-style shell on Scramjet 2.1 + Sapphire.
import { defaultConfig } from "@mercuryworkshop/scramjet";
import { Controller } from "@mercuryworkshop/scramjet-controller";
import EpoxyTransport from "@mercuryworkshop/epoxy-transport";
import { Sapphire } from "@x8r/sapphire";

const $ = (sel: string, root: ParentNode = document) => root.querySelector(sel) as HTMLElement;
const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const ic = (name: string, cls = "ic") => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;
const uid = () => Math.random().toString(36).slice(2, 10);

// ---- self-contained URL codec (stringified into proxied pages) ----------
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

// ---- persistent state ---------------------------------------------------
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

// ---- theme -------------------------------------------------------------
const mq = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const root = document.documentElement;
  if (settings.theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", settings.theme);
}
mq.addEventListener("change", () => { if (settings.theme === "system") applyTheme(); });
applyTheme();

// ---- toast -------------------------------------------------------------
let toastTimer = 0;
function toast(msg: string, ms = 2200) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, ms);
}

// ---- browser state ------------------------------------------------------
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
  "chrome://newtab/": "New Tab", "chrome://newtab": "New Tab", "chrome://bookmarks": "Bookmarks",
  "chrome://bookmarks/": "Bookmarks", "chrome://history": "History", "chrome://history/": "History",
  "chrome://settings": "Settings", "chrome://settings/": "Settings", "chrome://extensions": "Extensions",
  "chrome://extensions/": "Extensions", "chrome://webstore": "Chrome Web Store", "chrome://webstore/": "Chrome Web Store",
};
const isInternal = (url: string) => url.startsWith("chrome://");
const activeTab = () => tabs.find((t) => t.id === activeId)!;

function displayUrl(url: string) {
  return url.startsWith("chrome://") ? url.replace(/\/$/, "") : url;
}

function searchUrl(q: string) {
  const enc = encodeURIComponent(q);
  if (settings.search === "google") return `https://www.google.com/search?q=${enc}`;
  if (settings.search === "bing") return `https://www.bing.com/search?q=${enc}`;
  return `https://duckduckgo.com/?q=${enc}`;
}

function normalizeInput(raw: string): string {
  const text = raw.trim();
  if (!text) return "chrome://newtab/";
  if (/^(chrome|https?|about):\/\//i.test(text)) return text;
  if (/^(about|file):/i.test(text)) return text;
  if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(text) || /^localhost(:\d+)?(\/.*)?$/i.test(text)) return "https://" + text;
  if (/^[\w-]+(:\d+)?\/.*/.test(text) && !/\s/.test(text)) return "https://" + text;
  return searchUrl(text);
}

// ---- proxy boot ---------------------------------------------------------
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
      sapphire.onChange(() => { if (activeTab()?.url.startsWith("chrome://extensions")) renderInternal(activeTab()); });
      bootState = "ready";
      if (activeTab()?.url.startsWith("chrome://webstore")) renderInternal(activeTab());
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

// A Sapphire extension page URL (e.g. chrome-extension://id/popup.html) is turned
// into the proxied alias URL by sapphire.resolveUrl; load it in a web tab.
function resolveExtUrl(url: string) {
  try { return sapphire ? sapphire.resolveUrl(url) : url; } catch { return url; }
}

// ---- tabs ---------------------------------------------------------------
function newTab(url = "chrome://newtab/", opts: { active?: boolean; openerTabId?: number } = {}): Tab {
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
      ? ic(t.url.includes("settings") ? "settings" : t.url.includes("history") ? "history" : t.url.includes("bookmarks") ? "bookmark" : t.url.includes("extensions") ? "ext" : t.url.includes("webstore") ? "ext" : "search")
      : `<span>${esc((t.url.startsWith("http") ? (new URL(t.url).hostname || "w") : "w").replace("www.", "")[0]?.toUpperCase() || "W")}</span>`;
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

// ---- navigation ---------------------------------------------------------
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
    tab.title = CHROME_PAGES[url] || "Syndicate";
    tab.loaded = true;
    tab.loadingSince = undefined;
    if (tab.iframe) { tab iframe.remove(); }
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
