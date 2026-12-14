# syntax=docker/dockerfile:1

# ---- deps -------------------------------------------------------------------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- build ------------------------------------------------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The build only needs placeholder values; real secrets are injected at runtime.
ENV DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres
ENV SESSION_SECRET=build-time-placeholder-not-a-real-secret
ENV SOCKET_TICKET_SECRET=build-time-placeholder-not-a-real-secret
RUN npm run build

# ---- runtime ----------------------------------------------------------------
FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 1001 app \
    && useradd --system --uid 1001 --gid app app

# node_modules is required at runtime: server.ts runs through tsx and the
# worker/migration scripts are TypeScript.
COPY --from=deps /app/node_modules ./node_modules
COPY --chown=app:app . .

RUN mkdir -p var/uploads var/outbox && chown -R app:app var

USER app
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Migrations run at boot so a fresh database is always schema-complete.
CMD ["sh", "-c", "node --import tsx scripts/migrate.ts && node --import tsx server.ts"]
