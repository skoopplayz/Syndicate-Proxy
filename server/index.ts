// Syndicate Proxy server: Bun + Fastify + Wisp relay + Syndicate Cloud (Kyro-Cloud / Ottaplay) proxy.
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import path from "node:path";
import net from "node:net";
import tls from "node:tls";
import { existsSync } from "node:fs";
import { ddgSuggest } from "./suggest";
import { registerAI } from "./goose";

const root = path.resolve(import.meta.dir, "..");
const publicDir = path.join(root, "public");
const nm = path.join(root, "node_modules");
const scramjetDist = path.join(nm, "@mercuryworkshop/scramjet/dist");
const controllerDist = path.join(nm, "@mercuryworkshop/scramjet-controller/dist");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const trustProxy = process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true";
const WISP_VERSION = process.env.WISP_VERSION || "2";
const KYRO_PORT = Number(process.env.KYRO_PORT || 3012);
const STRATUS_PORT = Number(process.env.STRATUS_PORT || 3001);
const STRATUS_DIR = process.env.STRATUS_DIR || "/opt/stratus";
const STRATUS_API_KEY = process.env.STRATUS_API_KEY || "sk_live_name_here";
const buildId = process.env.BUILD_ID || "dev";
const app = Fastify({ logger: false, trustProxy });

app.addHook("onRequest", async (req, reply) => {
  if (trustProxy) {
    // Render terminates TLS in front of the app; keep client IP and protocol sane.
    const proto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim();
    if (proto) (req as any).protocol = proto;
  }
});

if (!existsSync(publicDir)) { console.error("public/ is missing. Run `bun run build` first."); process.exit(1); }
await app.register(fastifyStatic, { root: publicDir, prefix: "/", index: ["index.html"] });
await app.register(fastifyStatic, { root: scramjetDist, prefix: "/scramjet/", decorateReply: false });
// Scramjet inject script, plus a shim for extension pages. Extension pages must not see the
// app's service worker as their controller: extensions such as Stylus branch on
// navigator.serviceWorker.controller and break when it is set. Scramjet dispatches the
// Sapphire frame hooks (which install their service worker stand-in) after this script runs,
// so the shim wraps window.navigator and turns the stand-in's controller into null.
const injectBase = await Bun.file(path.join(controllerDist, "controller.inject.js")).text().catch(() => "");
const EXT_SW_SHIM = `\n;(function(){try{var p=(location&&location.pathname)||"",i=p.indexOf("/~/sj/");if(i<0)return;var seg=(p.slice(i+7).split("/")[2]||"").replace(/-/g,"+").replace(/_/g,"/");while(seg.length%4)seg+="=";var real="";try{real=atob(seg)}catch(e){}if(real.indexOf(".sapphire-extension.invalid")<0)return;var nav=window.navigator;if(!nav)return;var np=new Proxy(nav,{get:function(t,k){var v=Reflect.get(t,k,t);return typeof v==="function"?v.bind(t):v},defineProperty:function(t,prop,desc){if(prop==="serviceWorker"&&desc&&desc.value&&typeof desc.value==="object"){try{var c=desc.value;var w=new Proxy(c,{get:function(o,key){if(key==="controller")return null;var v=Reflect.get(o,key,o);return typeof v==="function"?v.bind(o):v}});var d={};for(var kk in desc)d[kk]=desc[kk];d.value=w;return Reflect.defineProperty(t,prop,d)}catch(e){}}return Reflect.defineProperty(t,prop,desc)}});Object.defineProperty(window,"navigator",{get:function(){return np},configurable:true,enumerable:true})}catch(e){}})();\n`;
app.get("/controller/controller.inject.js", async (req, reply) => {
  reply.header("content-type", "application/javascript; charset=utf-8").header("cache-control", "no-cache");
  return injectBase + EXT_SW_SHIM;
});
await app.register(fastifyStatic, { root: controllerDist, prefix: "/controller/", decorateReply: false });

app.get("/config.json", async (req, reply) => {
  const fwdProto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim();
  const hostHeader = (req.headers.host as string) || (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() || `localhost:${PORT}`;
  const proto = fwdProto || (hostHeader.startsWith("localhost") || hostHeader.startsWith("127.") ? "http" : "https");
  const wispUrl = process.env.PUBLIC_WISP_URL || `${proto === "https" ? "wss" : "ws"}://${hostHeader}/wisp/`;
  reply.header("cache-control", "no-store");
  return { wisp: wispUrl, prefix: "/~/sj/", scramjetPath: "/scramjet/scramjet.js", injectPath: "/controller/controller.inject.js", wasmPath: "/scramjet/scramjet.wasm", build: buildId };
});
app.get("/healthz", async () => ({ ok: true, service: "syndicate-proxy", build: buildId }));

// Syndicate Cloud backend (the Kyro-Cloud / Ottaplay service): forwards /kyro/* and /otta/* to the local server.
// Ottaplay sets is_vip=1 (Kyro forwards it as vip=1) on games that need a paid plan.
// Free games have vip=2, so remove vip=1 games from the game list.
function freeOttaGames(data: any) {
  if (!data || !Array.isArray(data.games)) return data;
  const games = data.games.filter((g: any) => Number(g && g.vip) !== 1);
  return { ...data, count: games.length, games };
}
async function proxyKyro(req: any, reply: any) {
  try {
    const headers: any = {
      "content-type": "application/json",
      host: String(req.headers.host || ""),
      "x-forwarded-proto": String(req.headers["x-forwarded-proto"] || "https"),
    };
    const init: any = { method: req.method, headers, signal: AbortSignal.timeout(120000) };
    if (req.method !== "GET" && req.method !== "HEAD") init.body = JSON.stringify(req.body ?? {});
    const r = await fetch(`http://127.0.0.1:${KYRO_PORT}${req.raw.url}`, init);
    const buf = Buffer.from(await r.arrayBuffer());
    const kyroPath = String(req.raw.url || "").split("?")[0];
    if (req.method === "GET" && kyroPath === "/otta/v1/games" && r.ok) {
      try {
        const data = freeOttaGames(JSON.parse(buf.toString("utf8")));
        return reply.code(200).header("content-type", "application/json").header("cache-control", "no-store").send(JSON.stringify(data));
      } catch {}
    }
    return reply.code(r.status).header("content-type", r.headers.get("content-type") || "application/json").send(buf);
  } catch { return reply.code(502).send({ error: "Syndicate Cloud is not running" }); }
}
for (const url of ["/kyro", "/kyro/*", "/otta/*"]) {
  app.route({ method: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], url, handler: proxyKyro });
}

// stratus-api (RaccoonGame) proxy: account pool, session launch, signalling relay.
let stratusGames: any = null;
app.get("/cloud/games", async (req, reply) => {
  if (!stratusGames) {
    try { stratusGames = JSON.parse(await Bun.file(path.join(STRATUS_DIR, "cloud.json")).text()); }
    catch { return reply.code(503).send({ error: "Stratus game list is not available" }); }
  }
  return stratusGames;
});
async function proxyStratus(req: any, reply: any) {
  try {
    const headers: any = {
      "content-type": "application/json",
      "x-api-key": STRATUS_API_KEY,
      host: String(req.headers.host || ""),
      "x-forwarded-proto": String(req.headers["x-forwarded-proto"] || "https"),
    };
    const init: any = { method: req.method, headers, signal: AbortSignal.timeout(900000) };
    if (req.method !== "GET" && req.method !== "HEAD") init.body = JSON.stringify(req.body ?? {});
    const r = await fetch(`http://127.0.0.1:${STRATUS_PORT}${req.raw.url}`, init);
    reply.hijack();
    reply.raw.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/json", "cache-control": "no-cache" });
    if (r.body) {
      const reader = (r.body as any).getReader();
      for (;;) { const { done, value } = await reader.read(); if (done) break; reply.raw.write(Buffer.from(value)); }
    }
    reply.raw.end();
  } catch { if (!reply.raw.headersSent) reply.code(502).send({ error: "Stratus backend is not running" }); }
}
app.route({ method: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], url: "/cloud/v1/*", handler: proxyStratus });
app.get("/api/cloud/embed-data", async (req, reply) => {
  try {
    const q = (req.raw.url || "").split("?")[1] || "";
    const r = await fetch(`http://127.0.0.1:${STRATUS_PORT}/cloud/v1/embed-data?${q}`);
    return reply.code(r.status).header("content-type", "application/json").send(await r.text());
  } catch { return reply.code(502).send({ error: "Stratus backend is not running" }); }
});

// GM Shelf catalog: reads the four gmshelf game lists and serves them from jsDelivr.
const GS_REPOS = ["truffled", "ugs", "seraph", "ckv"];
let gsCache: { at: number; games: any[] } | null = null;
async function gmshelf(): Promise<any[]> {
  if (gsCache && Date.now() - gsCache.at < 3600000) return gsCache.games;
  const cdn = (r: string) => `https://cdn.jsdelivr.net/gh/gmshelf/${r}@main`;
  const out: any[] = [];
  for (const r of GS_REPOS) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/gmshelf/${r}/main/${r}.json`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) continue;
      const data: any = await res.json();
      const arr: any[] = Array.isArray(data) ? data : (data.games || []);
      for (const g of arr) {
        if (!g || !g.url || !g.name) continue;
        const url = String(g.url);
        const parts = url.split("?")[0].split("/").filter(Boolean);
        let base = (parts.pop() || "").replace(/\.html?$/i, "");
        if ((!base || base === "index") && parts.length) base = parts[parts.length - 1];
        let img = String(g.img || "");
        if (!img || img.includes("placeholder")) {
          const ext = r === "truffled" ? "webp" : "jpg";
          img = (r === "ugs") ? "" : `https://cdn.jsdelivr.net/gh/gmshelf/${r === "ckv" ? "seraph" : r}@main/covers/${encodeURIComponent(base)}.${ext}`;
        } else if (img.startsWith("/")) img = cdn(r) + img;
        // Games go through /gm/ on this server: jsDelivr sends .html as text/plain,
        // so the browser would show source code instead of the game.
        const gmPath = (url.startsWith("/") ? url : "/" + url).replace(/^\/+/, "");
        out.push({ name: String(g.name).trim(), url: `/gm/${r}/${gmPath}`, img, src: r });
      }
    } catch {}
  }
  gsCache = { at: Date.now(), games: out };
  return out;
}
// GM Shelf game files: same files as the jsDelivr catalog, but with real content types.
const GM_REPOS = new Set(["truffled", "ugs", "seraph", "ckv"]);
const gmOrder: Record<string, number[]> = {}; // repo -> source order that worked last
const GM_MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".mjs": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8" };
app.get("/gm/:repo/*", async (req, reply) => {
  const params = req.params as any;
  const repo = String(params.repo || "").toLowerCase();
  const rest = String(params["*"] || "");
  if (!GM_REPOS.has(repo) || !rest || rest.includes("..")) return reply.code(400).send({ error: "bad game path" });
  const rawUrl = req.raw.url || "";
  const qs = rawUrl.includes("?") ? rawUrl.slice(rawUrl.indexOf("?")) : "";
  const headers: Record<string, string> = {};
  if (req.headers.range) { headers.range = String(req.headers.range); headers["accept-encoding"] = "identity"; }
  // jsDelivr rejects some repos as too large (403), and the versioned and unversioned
  // paths fail for different repos. Try each source, then raw GitHub as a fallback.
  const srcs = [
    `https://cdn.jsdelivr.net/gh/gmshelf/${repo}@main/${rest}${qs}`,
    `https://cdn.jsdelivr.net/gh/gmshelf/${repo}/${rest}${qs}`,
    `https://raw.githubusercontent.com/gmshelf/${repo}/main/${rest}${qs}`,
  ];
  const order = gmOrder[repo] || [0, 1, 2];
  let r: Response | null = null;
  let lastErr = 0;
  for (const i of order) {
    try {
      const res = await fetch(srcs[i], { headers, signal: AbortSignal.timeout(30000) });
      if (res.ok || res.status === 206) { r = res; break; }
      lastErr = res.status;
      if (res.status !== 404 && res.status !== 403) break;
    } catch { lastErr = 502; }
  }
  if (!r) {
    if (lastErr === 404) return reply.code(404).send({ error: "game file not found" });
    return reply.code(502).send({ error: "game file fetch failed" });
  }
  const used = srcs.indexOf((r as any).url || "");
  if (used >= 0) gmOrder[repo] = [used, ...order.filter((x) => x !== used)];
  const ext = ((rest.match(/\.[a-z0-9]+$/i) || [""])[0] || "").toLowerCase();
  let ct = GM_MIME[ext] || r.headers.get("content-type") || "application/octet-stream";
  if (!GM_MIME[ext] && ct.startsWith("text/plain") && ext !== ".txt") ct = "application/octet-stream";
  reply.code(r.status).header("content-type", ct).header("cache-control", "public, max-age=3600").header("access-control-allow-origin", "*");
  const cr = r.headers.get("content-range"); if (cr) reply.header("content-range", cr);
  const ar = r.headers.get("accept-ranges"); if (ar) reply.header("accept-ranges", "bytes");
  const len = r.headers.get("content-length"); if (len && !r.headers.get("content-encoding")) reply.header("content-length", len);
  return reply.send(r.body);
});
app.get("/api/gmshelf", async (req, reply) => {
  const games = await gmshelf();
  const q = String((req.query as any).q || "").trim().toLowerCase().slice(0, 60);
  const source = String((req.query as any).source || "").trim().toLowerCase();
  const list = games.filter((g) => (!source || g.src === source) && (!q || g.name.toLowerCase().includes(q)));
  return { total: games.length, count: list.length, games: list };
});

// TLS certificate lookup for the address-bar lock / certificate viewer.
const tlsCache = new Map<string, { at: number; data: any }>();
app.get("/api/tls", async (req, reply) => {
  const host = String((req.query as any).u || "").trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return reply.code(400).send({ error: "bad host" });
  const hit = tlsCache.get(host);
  if (hit && Date.now() - hit.at < 3600000) return hit.data;
  try {
    const data: any = await new Promise((resolve, reject) => {
      const [h, p] = host.split(":");
      const socket = tls.connect({ host: h, port: Number(p || 443), servername: h, rejectUnauthorized: false, timeout: 8000 }, () => {
        try {
          const cert: any = socket.getPeerCertificate(true) || {};
          resolve({
            host: h,
            authorized: socket.authorized,
            protocol: socket.getProtocol() || "",
            cipher: (socket.getCipher() as any)?.name || "",
            subject: cert.subject || {},
            issuer: cert.issuer || {},
            valid_from: cert.valid_from || "",
            valid_to: cert.valid_to || "",
            serial: cert.serialNumber || "",
            san: cert.subjectaltname || "",
            fingerprint256: cert.fingerprint256 || "",
          });
        } catch (e) { reject(e); } finally { socket.end(); }
      });
      socket.on("error", reject);
      socket.on("timeout", () => { socket.destroy(); reject(new Error("timeout")); });
    });
    tlsCache.set(host, { at: Date.now(), data });
    return data;
  } catch (err: any) { return reply.code(502).send({ error: "TLS lookup failed: " + (err?.message || err) }); }
});

// AI page: Goose AI backend (DuckDuckGo AI chat, no API key needed).
registerAI(app);

// DuckDuckGo autocomplete: the server fetches it so the browser never calls DuckDuckGo directly.
app.get("/api/suggest", async (req, reply) => {
  const q = String((req.query as any).q || "").trim().slice(0, 120);
  if (!q) return { q: "", suggestions: [] };
  const r = await ddgSuggest(q);
  if (!r.list.length && r.error) return reply.code(502).send({ error: "suggest failed: " + r.error });
  return { q, suggestions: r.list };
});

// Chrome Web Store live search: reads the official search results page.
const searchCache = new Map<string, { at: number; results: any[] }>();
function decodeEntities(t: string) {
  return t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&nbsp;/g, " ");
}
app.get("/api/store/search", async (req, reply) => {
  const q = String((req.query as any).q || "").trim().slice(0, 80);
  if (!q) return { results: [] };
  const key = q.toLowerCase();
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < 600000) return { results: hit.results };
  try {
    const res = await fetch("https://chromewebstore.google.com/search/" + encodeURIComponent(q) + "?hl=en", {
      headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", "accept-language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return reply.code(502).send({ error: "store search failed " + res.status });
    const html = await res.text();
    const results: any[] = [];
    const seen = new Set<string>();
    for (const part of html.split('data-item-id="').slice(1)) {
      const id = part.slice(0, 32);
      if (!/^[a-p]{32}$/.test(id) || seen.has(id)) continue;
      const block = part.slice(0, 6000);
      const nameM = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
      if (!nameM) continue;
      const name = decodeEntities(nameM[1].replace(/<[^>]+>/g, "").trim());
      if (!name) continue;
      let icon = "";
      const imgs = block.match(/src="https:\/\/lh3\.googleusercontent\.com\/[^"]+"/g) || [];
      for (const im of imgs) {
        const src = im.slice(5, -1);
        const tail = src.split("=").pop() || "";
        if (/^s\d+$/.test(tail)) { icon = src.replace(/=s\d+$/, "=s128"); break; }
      }
      seen.add(id);
      results.push({ id, name, icon, author: "Chrome Web Store", desc: "", category: "Chrome Web Store", mv: 3 });
      if (results.length >= 18) break;
    }
    searchCache.set(key, { at: Date.now(), results });
    return { results };
  } catch (err: any) {
    return reply.code(502).send({ error: "store search error: " + (err?.message || err) });
  }
});

// Chrome Web Store CRX download
app.get("/api/crx/:id", async (req, reply) => {
  const id = String((req.params as any).id || "");
  if (!/^[a-p]{32}$/.test(id)) return reply.code(400).send({ error: "bad extension id" });
  const x = `id=${id}&installsource=ondemand&uc`;
  const url = `https://clients2.google.com/service/update2/crx?response=redirect&acceptformat=crx2,crx3&prodversion=9999.0.0.0&x=${encodeURIComponent(x)}`;
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok || !res.body) return reply.code(502).send({ error: "store fetch failed: " + res.status });
    const buf = new Uint8Array(await res.arrayBuffer());
    const magic = String.fromCharCode(buf[0] || 0, buf[1] || 0, buf[2] || 0, buf[3] || 0);
    if (buf.length < 1000 || (magic !== "Cr24" && magic !== "Crx2" && magic !== "PK\x03\x04")) return reply.code(502).send({ error: "store did not return a CRX" });
    reply.header("content-type", "application/x-chrome-extension").header("cache-control", "public, max-age=86400");
    return reply.send(Buffer.from(buf));
  } catch (err: any) { return reply.code(502).send({ error: "store fetch error: " + (err?.message || err) }); }
});

// Favicon proxy (bookmarks + tabs): DuckDuckGo icon service, Google fallback.
const favCache = new Map<string, { type: string; body: Buffer }>();
app.get("/api/favicon", async (req, reply) => {
  let host = String((req.query as any).u || "").trim().toLowerCase();
  try { if (host.includes("://")) host = new URL(host).hostname; } catch {}
  host = host.replace(/^www\./, "").replace(/[^a-z0-9.-]/g, "");
  if (!host || !host.includes(".")) return reply.code(400).send({ error: "bad host" });
  const hit = favCache.get(host);
  if (hit) { reply.header("content-type", hit.type).header("cache-control", "public, max-age=604800"); return reply.send(hit.body); }
  const sources = [`https://icons.duckduckgo.com/ip3/${host}.ico`, `https://www.google.com/s2/favicons?domain=${host}&sz=64`];
  for (const src of sources) {
    try {
      const res = await fetch(src, { redirect: "follow" });
      if (!res.ok) continue;
      const body = Buffer.from(await res.arrayBuffer());
      if (body.length < 40) continue;
      const ct = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!ct.startsWith("image/") && !ct.includes("icon")) continue;
      const type = ct.startsWith("image/") ? ct : (body[0] === 0x89 ? "image/png" : "image/x-icon");
      favCache.set(host, { type, body });
      reply.header("content-type", type).header("cache-control", "public, max-age=604800");
      return reply.send(body);
    } catch {}
  }
  return reply.code(404).send({ error: "no favicon" });
});

// Chrome Web Store official icon (reads the listing's og:image)
const iconCache = new Map<string, { type: string; body: Buffer }>();
app.get("/api/store/icon/:id", async (req, reply) => {
  const id = String((req.params as any).id || "");
  if (!/^[a-p]{32}$/.test(id)) return reply.code(400).send({ error: "bad extension id" });
  const hit = iconCache.get(id);
  if (hit) { reply.header("content-type", hit.type).header("cache-control", "public, max-age=86400"); return reply.send(hit.body); }
  try {
    const page = await fetch(`https://chromewebstore.google.com/detail/${id}`, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", "accept-language": "en-US,en;q=0.9" } });
    const html = await page.text();
    const m = html.match(/<meta property="og:image" content="([^"]+)"/);
    if (!m) return reply.code(404).send({ error: "no icon" });
    const iconUrl = m[1].replace(/=s\d+.*$/, "=s128");
    const img = await fetch(iconUrl);
    if (!img.ok) return reply.code(502).send({ error: "icon fetch failed" });
    const body = Buffer.from(await img.arrayBuffer());
    const type = img.headers.get("content-type") || "image/png";
    if (body.length < 200) return reply.code(502).send({ error: "icon empty" });
    iconCache.set(id, { type, body });
    reply.header("content-type", type).header("cache-control", "public, max-age=86400");
    return reply.send(body);
  } catch (err: any) { return reply.code(502).send({ error: "icon error: " + (err?.message || err) }); }
});

app.setNotFoundHandler(async (req, reply) => {
  if (req.method === "GET" && !path.extname(req.url.split("?")[0])) return reply.type("text/html; charset=utf-8").sendFile("index.html");
  return reply.code(404).type("text/plain").send("Not found");
});

const server = app.server as any;
server.on("upgrade", async (req: any, socket: any, head: any) => {
  const url: string = req.url || "";
  if (url.startsWith("/wisp/")) {
    try { (wisp as any).routeRequest(req, socket, head); } catch (err) { console.error("wisp upgrade failed", err); socket.destroy(); }
  } else if (url.startsWith("/otta/") || url.startsWith("/kyro/") || url.startsWith("/cloud/")) {
    // WebRTC signalling socket: pipe raw to the Syndicate Cloud (3012) or Stratus (3001) backend.
    const port = url.startsWith("/cloud/") ? STRATUS_PORT : KYRO_PORT;
    const conn = net.connect(port, "127.0.0.1", () => {
      const headers = Object.entries(req.headers || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\r\n");
      conn.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${headers}\r\n\r\n`);
      if (head && head.length) conn.write(head);
      socket.pipe(conn);
      conn.pipe(socket);
    });
    conn.on("error", () => socket.destroy());
    socket.on("error", () => conn.destroy());
  } else { socket.destroy(); }
});
(wisp as any).options.wisp_version = Number(WISP_VERSION) === 1 ? 1 : 2;
(wisp as any).options.allow_private_ips = false;
(wisp as any).options.allow_loopback_ips = false;
await app.listen({ port: PORT, host: HOST });
console.log(`Syndicate Proxy (Bun + Fastify + Scramjet 2.1) on http://${HOST}:${PORT}`);
