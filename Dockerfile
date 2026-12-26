# Syndicate Proxy image: Bun + Fastify + Scramjet 2.1 + Sapphire + Wisp relay.
FROM oven/bun:1.3.14-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
RUN bun install --ignore-scripts

COPY . .
RUN bun run build

EXPOSE 3000
CMD ["bun", "server/index.ts"]
