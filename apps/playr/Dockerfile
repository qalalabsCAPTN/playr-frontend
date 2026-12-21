# PlayR storefront — Cloud Run / GCR image
# Build from monorepo root:
#   docker build -f apps/playr/Dockerfile -t playr-storefront .
# Never bake secrets into layers. Bind via Cloud Run Secret Manager at deploy.

FROM node:20-bookworm-slim AS base
WORKDIR /app
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.1.0 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/playr/package.json ./apps/playr/
COPY packages/ui/package.json ./packages/ui/
COPY packages/nectar-core/package.json ./packages/nectar-core/
RUN pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/playr/node_modules ./apps/playr/node_modules
COPY --from=deps /app/packages ./packages
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV DOCKER_BUILD=1
ENV PLAYR_STANDALONE=1
ENV NEXT_PUBLIC_BRAND_ID=playr
# Public placeholders only — real values injected at runtime
ENV NEXT_PUBLIC_SITE_URL=https://playr.in
RUN pnpm --filter playr build

FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=8080
ENV HOSTNAME=0.0.0.0
ENV NEXT_PUBLIC_BRAND_ID=playr

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/apps/playr/public ./apps/playr/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/playr/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/playr/.next/static ./apps/playr/.next/static

USER nextjs
EXPOSE 8080
CMD ["node", "apps/playr/server.js"]
