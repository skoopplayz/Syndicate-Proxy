#!/usr/bin/env node
// Hydrates Syndicate Proxy before a build.
//
// Syndicate Proxy is a redesign layered on the open-source Interstellar project
// (UseInterstellar/Interstellar, pinned at commit 825340d). This repo carries the redesigned
// pages, styles and scripts; everything that stayed upstream-owned (media, themes, JSON
// catalogs, worker code, patches, the upstream build pipeline) is copied in from the pinned
// tarball here, so the repo stays small and every fork builds the same way.
//
// Rules:
//   - a file that already exists in the repo is never overwritten;
//   - the icon/favicon/decoy binaries, Font Awesome webfonts and upstream build.js are always
//     hydrated when missing;
//   - src/build.js is taken from upstream and patched with this project's two changes
//     (opaque-route count and Chromium-style href rewriting).
//
// Usage: node scripts/hydrate.mjs            (offline-safe: skips what is already present)
//        HYDRATE_TARGET=some/dir node scripts/hydrate.mjs    (hydrate a copy, for tests)
import fs, { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const UPSTREAM_REPO = "UseInterstellar/Interstellar";
const UPSTREAM_REF = "825340d";
const TARBALL_URL = `https://codeload.github.com/${UPSTREAM_REPO}/tar.gz/${UPSTREAM_REF}`;
const FONT_BASE = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/webfonts/";
const FONT_FILES = ["fa-solid-900.woff2", "fa-regular-400.woff2", "fa-brands-400.woff2", "fa-v4compatibility.woff2"];

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.HYDRATE_TARGET ? path.resolve(process.env.HYDRATE_TARGET) : path.resolve(SCRIPT_DIR, "..");

// Paths that stay repo-owned or are fetched on purpose (never copied verbatim from upstream).
const SKIP_PREFIXES = ["static/assets/media/background/", "static/assets/vendor/", "dist/", "node_modules/", ".git/", "vendor/", ".github/", ".vscode/"];
// Paths copied even though they are binary/large.
const FORCE_PREFIXES = ["static/assets/media/icons/", "static/assets/media/favicon/", "static/decoy/"];

const stats = { kept: 0, written: 0, media: 0, buildJs: 0, skipped: 0, bareMux: 0 };

function patchUpstreamBuild(source) {
  let out = source;
  // 1. main.js no longer injects a navbar, so the app JS has 12 clean route literals, not 16.
  const countLine = "const ROUTE_REWRITE_COUNT = 16;";
  if (!out.includes(countLine)) throw new Error("hydrate: ROUTE_REWRITE_COUNT line not found in upstream src/build.js");
  out = out.replace(countLine, "const ROUTE_REWRITE_COUNT = 12;");
  // 2. Rewrite Chromium-style href="/apps" links in HTML (bookmarks bar, kebab menu, shortcuts)
  //    to the same opaque per-build routes the JS uses.
  const anchor = "html = replaceAll(html, 'src=\"/home\"', `src=\"${pageRoutes[\"/home\"]}\"`);";
  if (!out.includes(anchor)) throw new Error("hydrate: HTML route anchor not found in upstream src/build.js");
  const addition = `${anchor}\n      // Chromium-style hrefs in the chrome (bookmarks bar, kebab menu, shortcuts) use the opaque routes too.\n      for (const [clean, token] of Object.entries(pageRoutes)) html = replaceAll(html, \`href="\${clean}"\`, \`href="\${token}"\`);`;
  out = out.replace(anchor, addition);
  return out;
}

function want(rel) {
  if (SKIP_PREFIXES.some(prefix => rel.startsWith(prefix))) return false;
  if (rel === "src/build.js") return true;
  if (FORCE_PREFIXES.some(prefix => rel.startsWith(prefix))) return true;
  return true;
}

function handleFile(rel, buffer) {
  if (!want(rel)) {
    stats.skipped++;
    return;
  }
  const dest = path.join(ROOT, rel);
  const force = FORCE_PREFIXES.some(prefix => rel.startsWith(prefix));

  if (rel === "src/build.js") {
    if (existsSync(dest) && !process.env.HYDRATE_FORCE_BUILD_JS) {
      stats.kept++;
      return;
    }
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, patchUpstreamBuild(buffer.toString("utf8")), "utf8");
    stats.buildJs++;
    return;
  }

  if (existsSync(dest)) {
    if (force) stats.media++;
    else stats.kept++;
    return;
  }
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, buffer);
  if (force) stats.media++;
  else stats.written++;
}

// Minimal streaming tar reader: only regular files are handed to handleFile.
class TarStream {
  constructor(onFile) {
    this.onFile = onFile;
    this.rest = Buffer.alloc(0);
    this.state = "header";
    this.entry = null;
    this.remaining = 0;
    this.pad = 0;
    this.chunks = [];
  }

  push(chunk) {
    this.rest = this.rest.length ? Buffer.concat([this.rest, chunk]) : chunk;
    for (;;) {
      if (this.state === "header") {
        if (this.rest.length < 512) return;
        const header = this.rest.subarray(0, 512);
        this.rest = this.rest.subarray(512);
        const name = header.toString("utf8", 0, 100).replace(/\0.*$/s, "");
        if (!name) {
          this.state = "done";
          return;
        }
        const type = String.fromCharCode(header[156] || 48);
        const sizeText = header.toString("utf8", 124, 136).replace(/\0.*$/s, "").trim();
        const size = parseInt(sizeText || "0", 8) || 0;
        this.entry = { name, type };
        this.remaining = size;
        this.pad = (512 - (size % 512)) % 512;
        this.chunks = [];
        const regular = type === "0" || type === "\0" || type === "7";
        this.state = regular && size >= 0 ? "data" : "skip";
        continue;
      }
      if (this.state === "data" || this.state === "skip") {
        if (this.remaining > 0) {
          if (!this.rest.length) return;
          const take = Math.min(this.remaining, this.rest.length);
          if (this.state === "data") this.chunks.push(this.rest.subarray(0, take));
          this.rest = this.rest.subarray(take);
          this.remaining -= take;
          if (this.remaining > 0) continue;
        }
        if (this.pad > 0) {
          if (!this.rest.length) return;
          const takePad = Math.min(this.pad, this.rest.length);
          this.rest = this.rest.subarray(takePad);
          this.pad -= takePad;
          if (this.pad > 0) continue;
        }
        const entry = this.entry;
        if (this.state === "data") {
          // GitHub tarballs wrap everything in one `Interstellar-<sha>/` root directory.
          const slash = entry.name.indexOf("/");
          const rel = slash > 0 ? entry.name.slice(slash + 1) : entry.name;
          this.onFile(rel, Buffer.concat(this.chunks));
        }
        this.chunks = [];
        this.state = "header";
        continue;
      }
      return;
    }
  }
}

// Upstream patches bare-mux@2.1.9 so a dead SharedWorker is replaced under a fresh name.
// The same fix is applied here directly to node_modules after install, so no binary patch file
// has to live in this repo.
function patchBareMux() {
  const target = path.join(ROOT, "node_modules/@mercuryworkshop/bare-mux/dist/index.mjs");
  if (!existsSync(target)) return;
  let code = fs.readFileSync(target, "utf8");
  if (code.includes("__bmRecoverName")) {
    stats.bareMux = 1;
    return;
  }
  const edits = [
    [
      'const e=20,t=globalThis.fetch',
      'function __bmRecoverName(){try{return "bare-mux-worker-"+crypto.randomUUID()}catch(_){return "bare-mux-worker-"+Date.now()+"-"+Math.random().toString(36).slice(2)}}\nconst e=20,t=globalThis.fetch',
    ],
    ['function l(e,t){const a=new r(e,"bare-mux-worker")', 'function l(e,t,n){const w=n||"bare-mux-worker";const a=new r(e,w)'],
    ["createChannel(e,t){if(self.clients)", "createChannel(e,t,n){if(self.clients)"],
    [
      'this.port=l(e,t),console.debug("bare-mux: setting localStorage bare-mux-path to",e)',
      'this.workerPath=e,this.port=l(e,t,n),console.debug("bare-mux: setting localStorage bare-mux-path to",e)',
    ],
    ['localStorage.");this.port=l(e,t)}}}', 'localStorage.");this.workerPath=e,this.port=l(e,t,n)}}}'],
    ['const a=new r(e,"bare-mux-worker");o.call(t.data.port', 'const a=new r(e,w);o.call(t.data.port'],
    ["this.createChannel(),await this.sendMessage(e,t)", "this.createChannel(this.workerPath,!0,__bmRecoverName()),await this.sendMessage(e,t)"],
  ];
  for (const [from, to] of edits) {
    if (!code.includes(from)) {
      console.warn(`  ! bare-mux patch anchor not found (version changed?): ${from.slice(0, 40)}`);
      return;
    }
    code = code.split(from).join(to);
  }
  fs.writeFileSync(target, code);
  stats.bareMux = 1;
  console.log("  + patched node_modules/@mercuryworkshop/bare-mux (worker recovery fix)");
}

async function downloadFonts() {
  const dir = path.join(ROOT, "static/assets/vendor/fontawesome/webfonts");
  for (const name of FONT_FILES) {
    const dest = path.join(dir, name);
    if (existsSync(dest) && statSync(dest).size > 0) continue;
    mkdirSync(dir, { recursive: true });
    const response = await fetch(FONT_BASE + name);
    if (!response.ok) throw new Error(`hydrate: could not fetch ${name} (${response.status})`);
    const buffer = Buffer.from(await response.arrayBuffer());
    writeFileSync(dest, buffer);
    stats.media++;
    console.log(`  + webfont ${name} (${buffer.length} bytes)`);
  }
}

async function main() {
  console.log(`Hydrating Syndicate Proxy into ${path.relative(process.cwd(), ROOT) || "."} from ${UPSTREAM_REPO}@${UPSTREAM_REF}`);
  mkdirSync(ROOT, { recursive: true });

  const response = await fetch(TARBALL_URL, { headers: { "user-agent": "syndicate-proxy-hydrate" } });
  if (!response.ok || !response.body) throw new Error(`hydrate: upstream download failed (${response.status})`);

  const tar = new TarStream(handleFile);
  const sink = new Writable({
    write(chunk, _encoding, callback) {
      try {
        tar.push(chunk);
        callback();
      } catch (err) {
        callback(err);
      }
    },
  });
  await pipeline(Readable.fromWeb(response.body), createGunzip(), sink);
  if (tar.state !== "done") throw new Error(`hydrate: tarball ended early (state ${tar.state}, ${tar.rest.length} bytes unread)`);

  await downloadFonts();
  patchBareMux();

  // nav.css is replaced by chrome.css in the Chromium redesign.
  rmSync(path.join(ROOT, "static/assets/css/nav.css"), { force: true });

  console.log(
    `Hydration done: ${stats.written} upstream files added, ${stats.media} media files present, ${stats.kept} repo files kept, build.js ${stats.buildJs ? "hydrated + patched" : "already present"}, bare-mux ${stats.bareMux ? "patched" : "not installed"}`,
  );

  for (const required of ["package.json", "src/build.js", "src/server.js", "static/home.html", "static/settings.html", "static/assets/css/chrome.css", "static/assets/js/chrome.js"]) {
    if (!existsSync(path.join(ROOT, required))) throw new Error(`hydrate: required file missing after hydration: ${required}`);
  }
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
