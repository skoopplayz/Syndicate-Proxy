# Syndicate Proxy image: Bun + Fastify + Scramjet 2.1 + Sapphire + Wisp relay + Kyro-Cloud + stratus-api (Ottaplay).
FROM oven/bun:1.3.14-slim
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update \
 && apt-get install -y --no-install-recommends tor chromium git ca-certificates curl unzip \
 && rm -rf /var/lib/apt/lists/*

COPY package.json ./
RUN bun install --ignore-scripts

COPY . .
RUN bun run build

# Kyro-Cloud (Ottaplay launcher + session backend), its temp-mail service (malq),
# and stratus-api (account pool + WebRTC signalling backend).
ARG MALQ_COMMIT=20f36cbd30678fdf93d9812a3c447eb776e56faa
RUN git clone --depth 1 https://github.com/algebra2day/Kyro-Cloud.git /opt/kyro \
 && cd /opt/kyro/kyro-cloud \
 && bun install --ignore-scripts \
 && git clone https://github.com/VillainsRule/malq.git malq \
 && cd malq \
 && git checkout -q "$MALQ_COMMIT" \
 && bun install --ignore-scripts \
 && cd /opt/kyro/kyro-cloud \
 && git -C malq apply ../malq.patch \
 && cat torrc >> /etc/tor/torrc \
 && git clone --depth 1 https://github.com/x8rr/stratus-api.git /opt/stratus \
 && cd /opt/stratus/api \
 && bun install --ignore-scripts \
 && sed -i '/^[[:space:]]*\/\//d' sites.json

ENV KYRO_DIR=/opt/kyro/kyro-cloud \
    KYRO_PORT=3012 \
    STRATUS_DIR=/opt/stratus \
    STRATUS_PORT=3001 \
    STRATUS_API_KEY=sk_live_name_here \
    OTTA_CHROME=/usr/bin/chromium \
    OTTA_TOR_SOCKS=socks5://127.0.0.1:9050 \
    OTTA_TOR_CONTROL_PORT=9051 \
    OTTA_TOR_COOKIE=/var/lib/tor/otta_control_auth_cookie \
    HOME=/root

EXPOSE 3000
CMD ["bash", "scripts/start.sh"]
