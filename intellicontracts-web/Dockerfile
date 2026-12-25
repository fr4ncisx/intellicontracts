FROM oven/bun:1.2-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY packages/schemas/package.json ./packages/schemas/
COPY intellicontracts-api/package.json ./intellicontracts-api/
COPY intellicontracts-web/package.json ./intellicontracts-web/
RUN bun install

COPY packages/schemas ./packages/schemas/
WORKDIR /app/packages/schemas
RUN bun run build

WORKDIR /app
COPY intellicontracts-web ./intellicontracts-web/

FROM node:22-alpine AS builder
WORKDIR /app
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://localhost:3001}
COPY --from=deps /app/package.json /app/bun.lock ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages
COPY --from=deps /app/intellicontracts-web ./intellicontracts-web
WORKDIR /app/intellicontracts-web
ENV NODE_ENV=production
RUN npx next build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /app/intellicontracts-web/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/intellicontracts-web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/intellicontracts-web/.next/static ./.next/static
RUN mkdir -p /app/intellicontracts-web
COPY --from=builder --chown=nextjs:nodejs /app/intellicontracts-web/public ./intellicontracts-web/public
COPY --from=builder --chown=nextjs:nodejs /app/intellicontracts-web/.next/static ./intellicontracts-web/.next/static
USER nextjs
EXPOSE 3000
CMD ["sh", "-c", "if [ -f server.js ]; then exec node server.js; elif [ -f intellicontracts-web/server.js ]; then exec node intellicontracts-web/server.js; else exec node $(find . -name server.js -print -quit); fi"]
