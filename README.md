# Syndicate Proxy (v2)

Interstellar's features rebuilt as an ungoogled-Chromium style browser on **Bun + Fastify + Scramjet 2.1 + Sapphire**, with a built-in Wisp relay.

## Stack

- **Server**: Bun 1.3, Fastify 5, `@fastify/static`. One process serves the UI, the Scramjet assets and the Wisp relay on the same port (`/wisp/`).
- **Proxy**: `@mercuryworkshop/scramjet` 2.1.0 + `@mercuryworkshop/scramjet-controller` 0.1.0 (prefix `/~/sj/`), Epoxy transport (`@mercuryworkshop/epoxy-transport` 3.0.2), Wisp v2 via `@mercuryworkshop/wisp-js` 0.5.4.
- **Extensions**: `@x8r/sapphire` 0.1.4 (Scramjet plugin that emulates `chrome.*` APIs). Load a `.zip` or `.crx` from `chrome://extensions`.
- **Client**: `client/main.ts` bundled by `scripts/build-client.mjs` into `public/assets/app.js` (not committed).

## What is in this slice

- Tabs (new/close/select, middle-click close), omnibox, back/forward/reload/home, Ctrl+T/W/L/D/R, Alt+Left/Right.
- Bookmarks: star button, bookmarks bar, `chrome://bookmarks` manager (persisted in localStorage).
- History: `chrome://history` with search and clear.
- Settings: `chrome://settings` with Light / Dark / System theme (follows `prefers-color-scheme` automatically), search engine, bookmarks bar toggle, proxy status.
- Extensions: `chrome://extensions` lists installed extensions, loads unpacked zip/crx through Sapphire, open popup, enable/disable, remove.
- Chrome Web Store: live search through `/api/store/search`, real icons, `Install to Syndicate`.
- AI: `POST /api/ai` page rendered at `syndicate://ai`.
- Syndicate Cloud: `syndicate://cloud` shows the cloud gaming library and stream player inside the browser (Chromium-style page; backend is the local Kyro-Cloud / Ottaplay service).
- Games: source tabs (Play instantly / Game sites / Cloud gaming) in a grid.
- Page-stall watchdog: when a page does not finish loading in time, it retries automatically twice, then shows a Chromium-style error page.
- Scramjet frame tracking: URL bar and tab title follow the proxied page.

## Config

| Env | Meaning |
| --- | --- |
| `TRUST_PROXY` | `1` behind Render or another proxy. |
| `PUBLIC_WISP_URL` | Use an external Wisp relay instead of the built-in `/wisp/`. |
| `PORT` | Default `3000`. |

## Run locally

```bash
bun install
bun run build
bun server/index.ts
```

The Freebuff preview proxy does not forward WebSocket upgrades, so `/wisp/` cannot be reached through the preview URL. For preview only, start with `PUBLIC_WISP_URL=wss://wisp.mercurywork.shop/` or another public relay. On Render the built-in `/wisp/` endpoint is used.

## Deploy on Render

Push to `main`, then Render -> **New -> Blueprint** -> pick `Syndicate-Proxy`. `render.yaml` builds the `Dockerfile` (oven/bun:1.3.14-slim) and checks `/healthz`.

## Not yet built (next slices)

Syndicate accounts, DevTools, per-page 1:1 Chromium fidelity vs the official Chromium sources.

## Credits

- [Interstellar](https://github.com/UseInterstellar/Interstellar) (GPL-3.0) for the original proxy UI and features
- [Scramjet](https://github.com/MercuryWorkshop/scramjet) and [scramjet-controller](https://github.com/MercuryWorkshop/scramjet) (AGPL-3.0)
- [Sapphire](https://github.com/x8rr/sapphire) (MIT) by x8rr
- [wisp-js](https://github.com/MercuryWorkshop/wisp-js) and [epoxy-transport](https://github.com/MercuryWorkshop/epoxy-transport)
- Material icons (Apache-2.0) for toolbar glyphs, as used by Chromium
