# Syndicate Proxy

A clean **ungoogled-Chromium-style** web proxy UI, redesigned from the open-source
[Interstellar](https://github.com/UseInterstellar/Interstellar) project (v6.4.0).
Every Interstellar feature and icon is kept: games, apps, tabs, settings, cloaking,
themes, panic key, about:blank, pointer effects, particles and backgrounds, Scramjet
and Ultraviolet proxy frameworks, and Wisp transport options.

The whole interface now looks and behaves like a Chromium browser window:

- **Tab strip** (40px) with a rounded active tab, favicon, close button, `+` new tab button and window controls.
- **Toolbar** with back / forward / reload, a pill **omnibox** (search or URL), bookmark star, extensions, profile and kebab menu.
- **Bookmarks bar** with Games, Apps, Settings and Browser.
- **New Tab page** (`/`) with the logo, a random tip line, shortcut tiles and "Open in about:blank".
- **Apps / Games** as a Chromium app grid with search, category filter and pin buttons.
- **Settings** as `chrome://settings`: left sidebar (Appearance, Cloaking and startup, Proxy, Information, Storage and troubleshooting) with Material cards, switches and pills.
- **Browser shell** (`/tabs`): real tabs with favicons, an omnibox that accepts `chrome://newtab`, `chrome://apps`, `chrome://games` and `chrome://settings`, bookmarks/menu navigation into the active tab, horizontal / vertical / collapsed tab layouts, and pages loaded inside tabs hide their own chrome.
- Chromium-style error pages for 404, blocked sites and unreachable hosts.

## Verification checks (abhi)

[abhi](https://github.com/astrine-works/abhi) (`@astrine-works/abhi`, pinned `0.7.0`) protects the server:

- `guard.node()` runs in front of every route: visitors see an invisible proof-of-work
  "checking your browser" screen once, then get a signed pass cookie. Crawlers, web-filter
  classifiers, headless browsers and scrapers are stopped; search engines are not exempt.
- `/healthz` is exempt (`protect`) and returns `{"ok":true,...}` for Render health checks.
- Wisp WebSocket upgrades (`server.on("upgrade")`) require a same-origin `Origin` and a valid
  abhi pass (`guard.isVerified(req)`); otherwise the socket is destroyed.
- `harden(server, guard)` adds connection-level flood protection; `shield: true` adds
  site-wide attack mode and load shedding.
- Optional read-only panel at `/.abhi/panel` when `ABHI_PANEL_PASSWORD` is set.
- `ABHI_DISABLED=1` turns the guard off for local preview or automated tests.

Configure with environment variables (see `.env.example`):

| Variable | Purpose |
| --- | --- |
| `ABHI_SECRET` | Signs browser passes. **Required in production**, 16+ characters, same on every instance. |
| `ABHI_TRUST_PROXY` | Number of proxy hops in front of Node. `1` on Render (default). |
| `ABHI_PANEL_PASSWORD` | Optional password for `/.abhi/panel`. |
| `ABHI_DISABLED` | `1` disables abhi (local preview only). |

## Deploy to Render

The repo ships a [Render Blueprint](render.yaml):

1. Push/open this repo on GitHub, then in Render choose **New → Blueprint** and pick `Syndicate-Proxy`.
2. Render reads `render.yaml`: Node runtime, build command `pnpm build`, start command
   `node src/server.js`, health check `/healthz`, and generates `ABHI_SECRET` automatically.
3. Set `ABHI_PANEL_PASSWORD` if you want the abhi panel, then deploy.

Render runs `pnpm install` (dependencies are pinned in `package.json`) and then `pnpm build`, which
hydrates the upstream files, re-applies the upstream bare-mux worker-recovery fix to `node_modules`,
and builds the obfuscated `dist/`.

## Run locally

```bash
corepack enable            # or: npm i -g pnpm@10.33.0
pnpm install
pnpm build                 # hydrate + build dist/
ABHI_SECRET=change-me-please-0123456789 pnpm start
# open http://localhost:3000
```

Useful commands:

- `pnpm hydrate` – download the pinned upstream files (`UseInterstellar/Interstellar@825340d`), patch `src/build.js`, and patch bare-mux in `node_modules`.
- `ABHI_DISABLED=1 pnpm start` – run without the abhi check screen (for preview screenshots/tests).
- `pnpm build:netlify` / `pnpm build:cloudflare-pages` / `pnpm build:workers` – the upstream alternative targets still work (static hosts fall back to a configurable Wisp URL).

## How this repo is organised

Syndicate Proxy is a redesign overlay on Interstellar `825340d`:

- **In this repo**: the redesigned pages (`static/*.html`), Chromium CSS
  (`static/assets/css/{global,chrome,home,container,tabs,settings,error,effects}.css`),
  redesigned scripts (`main.js`, `chrome.js`, `home.js`, `launcher.js`, `tabs.js`),
  the SVG wallpaper set, `src/server.js` (with abhi + `/healthz`), `scripts/hydrate.mjs`,
  `render.yaml`, `Dockerfile`.
- **Hydrated at build time** by `scripts/hydrate.mjs` from the pinned upstream tarball:
  icons, favicons, decoy pages, Font Awesome webfonts, theme CSS, JSON catalogs, the
  remaining scripts, worker/filtering code, `config.js`, and `src/build.js` (patched with
  this project's two changes: 12 page-route literals and opaque-routing of `href="/..."` links).
  Files already present in the repo are never overwritten. Hydrate also applies the upstream
  bare-mux@2.1.9 worker-recovery fix directly to `node_modules` after install.

The upstream build then randomises asset paths, page routes, vendor chunks and proxy scopes,
obfuscates HTML/JS, and verifies the result before `dist/` is written.

## Credits and license

- Upstream project: [UseInterstellar/Interstellar](https://github.com/UseInterstellar/Interstellar) (GPL-3.0-or-later).
- Verification checks: [astrine-works/abhi](https://github.com/astrine-works/abhi) (MIT).
- Icons: Font Awesome Free 6.5.0 (CC BY 4.0 icons, SIL OFL fonts, MIT code), self-hosted.
- Syndicate Proxy keeps the upstream license: **GPL-3.0-or-later**. See `LICENSE`.
