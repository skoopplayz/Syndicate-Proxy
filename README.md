# Syndicate Proxy

A web proxy rebuilt as an ungoogled-Chromium style browser. It runs on Bun and Fastify with a
Wisp relay, Scramjet 2.1, the Scramjet controller, Epoxy transport and Sapphire extensions.

## Features

- Chromium-style tab strip, toolbar, omnibox, bookmarks bar, menus, find bar and page zoom
- Scramjet 2.1 proxy engine with Wisp 2 relay and Epoxy transport
- Sapphire extension support (load unpacked, store install, popup shelf)
- Syndicate pages: `syndicate://newtab`, `syndicate://apps`, `syndicate://games`, `syndicate://ai`,
  `syndicate://cloud`, `syndicate://webstore`, `syndicate://extensions`, `syndicate://settings`
- Syndicate Cloud (cloud PC game streaming; backend is the local Kyro-Cloud / Ottaplay service)
- DuckDuckGo search suggestions through `/api/suggest`
- Right-click menu, hide/show bookmarks bar, startup profile picker

## Run locally

```sh
bun install
bun run build
bun run start
```

Open http://localhost:3000.

For a public Wisp relay, start with `WISP_VERSION=2` and set `PUBLIC_WISP_URL`:

```
PUBLIC_WISP_URL=wss://wisp.example.com/ bun run start
```

The Freebuff preview proxy does not forward WebSocket upgrades, so `/wisp/` cannot be reached through the preview URL. For preview only, start with `PUBLIC_WISP_URL=wss://wisp.mercurywork.shop/` or another public relay. On Render the built-in `/wisp/` endpoint is used.

## Deploy on Render

Push to `main`, then Render -> **New -> Blueprint** -> pick `Syndicate-Proxy`. `render.yaml` builds the `Dockerfile` (oven/bun:1.3.14-slim), generates `ABHI_SECRET`, and checks `/healthz`.

## Not yet built (next slices)

Chrome Web Store page, AI sidebar (goose.ai), Syndicate accounts, DevTools, per-page 1:1 Chromium fidelity vs the official Chromium sources.

## Credits

- [Interstellar](https://github.com/UseInterstellar/Interstellar) (GPL-3.0) for the original proxy UI and features
- [Scramjet](https://github.com/MercuryWorkshop/scramjet) and [scramjet-controller](https://github.com/MercuryWorkshop/scramjet) (AGPL-3.0)
- [Sapphire](https://github.com/x8rr/sapphire) (MIT) by x8rr
- [wisp-js](https://github.com/MercuryWorkshop/wisp-js) and [epoxy-transport](https://github.com/MercuryWorkshop/epoxy-transport)
- [abhi](https://github.com/astrine-works/abhi) (MIT)
- Material icons (Apache-2.0) for toolbar glyphs, as used by Chromium
