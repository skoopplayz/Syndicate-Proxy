// Syndicate Proxy server: Bun + Fastify + abhi verification + Wisp relay.
// Static files come from public/ and the Scramjet / controller assets come
// straight from node_modules, so there is no copy step for them.
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { abhi } from "@astrine-works/abhi";
import { harden } from "@astrine-works/abhi/node";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import path from "node:path";
import { existsSync } from "node:fs";

const root = path.resolve(import.meta.dir, "..");
const publicDir = path.join(root, "public");
const nm = path.join(root, "node_modules");
const scramjetDist = path.join(nm, "@mercuryworkshop/scramjet/dist");
const controllerDist = path.join(nm, "@mercuryworkshop/scramjet-controller/dist");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const ABHI_DISABLED = process.env.ABHI_DISABLED === "1";
const trustProxy = process.env.ABHI_TRUST_PROXY === "1" || process.env.ABHI_TRUST_PROXY === "true";
const WISP_VERSION = process.env.WISP_VERSION || "2";
const buildId = process.env.BUILD_ID || "dev";

const app = Fastify({ logger: false, trustProxy });

// ---- abhi verification -------------------------------------------------
let guard: ReturnType<typeof abhi> | null = null;
if (!ABHI_DISABLED) {
  const secret = process.env.ABHI_SECRET;
  if (!secret || secret.length < 16) {
    console.error("ABHI_SECRET must be set (>= 16 chars) or set ABHI_DISABLED=1 for local preview.");
    process.exit(1);
  }
  guard = abhi({
    secret,
    shield: true,
    trustProxy,
    allowSearchEngines: false,
    title: "Syndicate",
    detectFilters: true,
    panel: process.env.ABHI_PANEL_PASSWORD ? { password: process.env.ABHI_PANEL_PASSWORD } : undefined,
    log: (e: any) => {
      if (e?.type === "block") console.log(`[abhi] block ${e.path || ""} (${e.ua || e.reason || ""})`);
    },
  });
  await guard.preload();
  console.log("abhi verification is on");
}

app.addHook("onRequest", async (req, reply) => {
  if (!guard) return;
  if (req.url === "/healthz" || req.url.startsWith("/healthz?") || req.url.startsWith("/.abhi/")) return;
  if (reply.raw.writableEnded) return;
  try {
    if (await guard.isVerified(req.raw as any)) return;
  } catch { /* fall through to the check */ }
  const mw = guard.node();
  await mw(req.raw as any, reply.raw as any, () => {});
  if (reply.raw.writableEnded || reply.raw.headersSent) reply.hijack();
});

// ---- static files ------------------------------------------------------
if (!existsSync(publicDir)) {
  console.error("public/ is missing. Run `bun run build` first.");
  process.exit(1);
}
await app.register(fastifyStatic, { root: publicDir, prefix: "/", index: ["index.html"] });
await app.register(fastifyStatic, { root: scramjetDist, prefix: "/scramjet/", decorateReply: false });
await app.register(fastifyStatic, { root: controllerDist, prefix: "/controller/", decorateReply: false });

// ---- config for the browser client ------------------------------------
app.get("/config.json", async (req, reply) => {
  const fwdProto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim();
  const hostHeader = (req.headers.host as string) || (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() || `localhost:${PORT}`;
  const proto = fwdProto || (hostHeader.startsWith("localhost") || hostHeader.startsWith("127.") ? "http" : "https");
  const wispUrl = process.env.PUBLIC_WISP_URL || `${proto === "https" ? "wss" : "ws"}://${hostHeader}/wisp/`;
  reply.header("cache-control", "no-store");
  return {
    wisp: wispUrl,
    prefix: "/~/sj/",
    scramjetPath: "/scramjet/scramjet.js",
    injectPath: "/controller/controller.inject.js",
    wasmPath: "/scramjet/scramjet.wasm",
    build: buildId,
  };
});

app.get("/healthz", async () => ({ ok: true, service: "syndicate-proxy", abhi: Boolean(guard), build: buildId }));

// ---- Chrome Web Store CRX download ------------------------------------
// Fetches the extension file from the Web Store update service and passes it
// to Sapphire in the browser. Only known-good catalogs call this, but the id
// is still validated here.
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
    if (buf.length < 1000 || (magic !== "Cr24" && magic !== "Crx2" && magic !== "PK\x03\x04")) {
      return reply.code(502).send({ error: "store did not return a CRX" });
    }
    reply.header("content-type", "application/x-chrome-extension").header("cache-control", "public, max-age=86400");
    return reply.send(Buffer.from(buf));
  } catch (err: any) {
    return reply.code(502).send({ error: "store fetch error: " + (err?.message || err) });
  }
});

app.setNotFoundHandler(async (req, reply) => {
  if (req.method === "GET" && !path.extname(req.url.split("?")[0])) {
    return reply.type("text/html; charset=utf-8").sendFile("index.html");
  }
  return reply.code(404).type("text/plain").send("Not found");
});

// ---- Wisp relay on the same port --------------------------------------
const server = app.server as any;
if (guard) harden(server, guard);
server.on("upgrade", async (req: any, socket: any, head: any) => {
  const url: string = req.url || "";
  if (url.startsWith("/wisp/")) {
    if (guard) {
      try {
        if (!(await guard.isVerified(req))) { socket.destroy(); return; }
      } catch { socket.destroy(); return; }
    }
    try {
      (wisp as any).routeRequest(req, socket, head);
    } catch (err) {
      console.error("wisp upgrade failed", err);
      socket.destroy();
    }
  } else {
    socket.destroy();
  }
});

(wisp as any).options.wisp_version = Number(WISP_VERSION) === 1 ? 1 : 2;
(wisp as any).options.allow_private_ips = false;
(wisp as any).options.allow_loopback_ips = false;

await app.listen({ port: PORT, host: HOST });
console.log(`Syndicate Proxy (Bun + Fastify + Scramjet 2.1) on http://${HOST}:${PORT}`);
