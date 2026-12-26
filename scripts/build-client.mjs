// Bundles the browser client (Chromium shell + Scramjet controller + Epoxy transport + Sapphire)
// into public/assets/app.js. Run by `bun run build` and after `bun install`.
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const result = await Bun.build({
  entrypoints: [join(root, "client/main.ts")],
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
