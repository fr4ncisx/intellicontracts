FROM oven/bun:1.2-debian AS builder
WORKDIR /app
COPY package.json bun.lock ./
COPY packages/schemas/package.json ./packages/schemas/
COPY intellicontracts-api/package.json ./intellicontracts-api/
COPY intellicontracts-web/package.json ./intellicontracts-web/
COPY intellicontracts-api/prisma ./intellicontracts-api/prisma/
RUN bun install

COPY packages/schemas ./packages/schemas/
COPY intellicontracts-api ./intellicontracts-api/

WORKDIR /app/packages/schemas
RUN bun run build

WORKDIR /app/intellicontracts-api
RUN bunx prisma generate
RUN bun run build

FROM oven/bun:1.2-debian AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    fonts-liberation \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
    NODE_OPTIONS="--expose-gc --max-old-space-size=512"
COPY --from=builder --chown=bun:bun /app/intellicontracts-api/package.json /app/bun.lock ./
COPY --from=builder --chown=bun:bun /app/node_modules ./node_modules
COPY --from=builder --chown=bun:bun /app/packages ./packages
COPY --from=builder --chown=bun:bun /app/intellicontracts-api/dist ./dist
COPY --from=builder --chown=bun:bun /app/intellicontracts-api/prisma ./prisma
COPY --from=builder --chown=bun:bun /app/intellicontracts-api/prisma.config.ts ./prisma.config.ts
RUN mkdir -p /app/storage && chown -R bun:bun /app/storage

USER bun

EXPOSE 3001
CMD ["bun", "dist/main.js"]
