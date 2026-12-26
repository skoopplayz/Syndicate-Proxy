#!/usr/bin/env bash
# Start Tor, the temp-mail API (malq), Kyro-Cloud (Ottaplay), stratus-api,
# then the Syndicate browser server.
set -e
K="${KYRO_DIR:-/opt/kyro/kyro-cloud}"
S="${STRATUS_DIR:-/opt/stratus}"
if command -v tor >/dev/null 2>&1; then
  tor >/tmp/tor.log 2>&1 &
fi
if [ -d "$K/malq" ]; then
  (cd "$K/malq" && exec bun src/main.ts) >/tmp/malq.log 2>&1 &
fi
if [ -f "$K/server.js" ]; then
  (cd "$K" && OTTA_HOST=127.0.0.1 OTTA_PORT="${KYRO_PORT:-3012}" OTTA_MAIL_HOST=http://127.0.0.1:4400 OTTA_QUALITY="${OTTA_QUALITY:-7}" exec bun server.js) >/tmp/kyro.log 2>&1 &
fi
if [ -f "$S/api/api.js" ]; then
  (cd "$S/api" && exec bun api.js) >/tmp/stratus.log 2>&1 &
fi
exec bun server/index.ts
