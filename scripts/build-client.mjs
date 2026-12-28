// Bundles the browser client (Chromium shell + Scramjet controller + Epoxy transport + Sapphire)
// into public/assets/app.js. Run by `bun run build` and after `bun install`.
// scripts/patch-main.mjs adds the app-side hooks (tab order, search engine list) before bundling.
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { patchMain } from "./patch-main.mjs";
import { patchRamjet } from "./ramjet-patch.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mainPath = join(root, "client/main.ts");
const generated = join(root, "client/.main.gen.ts");
const original = readFileSync(mainPath, "utf8");
const patched = patchRamjet(patchMain(original));
try {
  writeFileSync(generated, patched);
  const result = await Bun.build({
    entrypoints: [generated],
    outdir: join(root, "public/assets"),
    naming: "app.js",
    target: "browser",
    format: "esm",
    minify: false,
    sourcemap: "none",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }
  mkdirSync(join(root, "public/assets"), { recursive: true });
  for (const output of result.outputs) console.log("built", output.path.replace(root + "/", ""), output.size);
} finally {
  try { rmSync(generated, { force: true }); } catch {}
}
