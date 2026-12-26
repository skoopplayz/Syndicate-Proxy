# Syndicate Proxy container image (self-hosting alternative to Render's native Node runtime).
# Docker build: hydrates upstream files at the pinned commit, then builds dist/.
FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app

RUN corepack enable
COPY package.json ./
RUN pnpm install

COPY . .
RUN node scripts/hydrate.mjs && node src/build.js

EXPOSE 3000
CMD ["node", "src/server.js"]
