// Patch the browser client so it runs on the Ramjet proxy runtime instead of Scramjet.
// Ramjet 2.0.67-ramjet.4 ships with the same service worker, frame and plugin API,
// so the app keeps its layout; only the boot config, the version labels and the
// service worker update handling change. Applied after patchMain() in build-client.
const RULES = [
  [
    '      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });\n      await navigator.serviceWorker.ready;\n      const sw = reg.active || navigator.serviceWorker.controller || reg.waiting;',
    '      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });\n      if (reg.installing || reg.waiting) {\n        await new Promise<void>((resolve) => {\n          const w = (reg.installing || reg.waiting) as ServiceWorker;\n          const done = () => { if (w.state === "activated" || w.state === "redundant") resolve(); };\n          w.addEventListener("statechange", done);\n          setTimeout(resolve, 6000);\n          done();\n        });\n      }\n      await navigator.serviceWorker.ready;\n      const sw = reg.active || navigator.serviceWorker.controller || reg.waiting;',
  ],
  [
    '        scramjetConfig: scramjetConfig as any,\n        config: {\n          prefix: config.prefix || "/~/sj/",\n          codec: urlCodec,\n          scramjetPath: config.scramjetPath || "/scramjet/scramjet.js",\n          injectPath: config.injectPath || "/controller/controller.inject.js",\n          wasmPath: config.wasmPath || "/scramjet/scramjet.wasm",\n        } as any,',
    '        ramjetConfig: scramjetConfig as any,\n        config: {\n          prefix: config.prefix || "/~/sj/",\n          codec: urlCodec,\n          ramjetPath: "/scramjet/ramjet.js",\n          injectPath: "/controller/controller.inject.js",\n          wasmPath: "/scramjet/ramjet.wasm",\n          binaryWasmPath: "ramjet.wasm",\n        } as any,',
  ],
  [
    '    try {\n      (frame as any).hooks?.init?.post?.tap?.(() => { if (tab.loadingSince) { tab.loaded = true; tab.retries = 0; } });\n      (frame as any).hooks?.error?.tap?.((ctx: any) => showError(tab, "ERR_PROXY", ctx?.error || "The proxy could not load this page."));\n    } catch (err) { console.warn("frame hook tap failed", err); }',
    '    try {\n      const Plug = ((globalThis as any).$ramjetController as any).ManagedPlugin;\n      new Plug("syndicate-tab-hooks", []).tap((frame as any).hooks.init.post, () => { if (tab.loadingSince) { tab.loaded = true; tab.retries = 0; } });\n    } catch (err) { console.warn("frame hook tap failed", err); }',
  ],
  [
    '  $("#zoom-val").textContent = activeTab().zoom + "%";',
    '  const zv = $("#zoom-val"); if (zv) zv.textContent = activeTab().zoom + "%";',
  ],
  [
    'Ungoogled Chromium style · Scramjet 2.1 · Sapphire',
    'Ungoogled Chromium style · Ramjet 2.0.67 · Sapphire',
  ],
  [
    '<div class="rname">Proxy engine</div><div class="rdesc">Scramjet ${esc((defaultConfig as any)?.version || "2.1.0")}',
    '<div class="rname">Proxy engine</div><div class="rdesc">Ramjet ${esc((defaultConfig as any)?.version || "2.0.67-ramjet.4")}',
  ],
];

export function patchRamjet(src) {
  let out = src;
  for (const [from, to] of RULES) {
    if (from === to) continue;
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

export const RAMJET_RULES = RULES;
