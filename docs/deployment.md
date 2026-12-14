# Deployment — WhatsApp Messenger

## Environments

| Env | Database | Redis | Storage | Notes |
| --- | --- | --- | --- | --- |
| local (this sandbox) | PGlite wire server (`npm run db:dev`) | in-process fallback | local disk (`var/uploads`) | no Docker required |
| docker-compose | Postgres 16 | Redis 7 | local disk volume | `docker compose up` |
| production | managed Postgres 16+ | managed Redis 7 | S3-compatible bucket + CDN | TLS terminated at the proxy |

## Required variables

See `.env.example`. Mandatory in production: `APP_URL`, `DATABASE_URL`, `SESSION_SECRET`,
`SOCKET_TICKET_SECRET`. Calls need `STUN_URLS` and (for reliability) `TURN_URL`/`TURN_USERNAME`/
`TURN_CREDENTIAL`. Email/SMS need `SMTP_URL` or a provider key. AI needs `AI_PROVIDER` + key.
The app **fails fast** at boot when a required variable is missing or malformed (`lib/env.ts`).

## Build & run

```bash
npm ci
npm run db:migrate        # applies lib/db/migrations/*.sql
npm run build
npm start                 # node .next/standalone/server.js equivalent -> server.ts compiled
```

`server.ts` serves both Next and Socket.IO. Run at least two instances behind a sticky-session load balancer
when `REDIS_URL` is set (`@socket.io/redis-adapter` fans out events; sticky sessions still required for the
polling transport — websocket-only clients can skip stickiness).

## Docker

```bash
docker build -t whatsapp-messenger .
docker run --env-file .env -p 3000:3000 whatsapp-messenger
docker compose up            # app + postgres + redis
```

## Operational tasks

* **Migrations**: plain SQL in `lib/db/migrations`, applied with `npm run db:migrate`; they are ASCII-reviewable
  and can be applied with `psql` in a locked-down environment. Never edited after release.
* **Job worker**: `npm run worker` runs scheduled messages, status expiry, disappearing messages, media
  thumbnails and email/SMS outbox flush. Run it as a separate process (or enable `JOBS_INLINE=1` for small
  deployments, which runs the same loop in the web process).
* **Backups**: database nightly + storage bucket versioning. Media is not in Postgres, so the two must be
  backed up together (documented restore order: storage first, then DB).
* **Health**: `GET /api/health` returns `{ status, uptime, env }` and answers 200 only when the process can serve.
* **Reverse proxy**: forward `Upgrade`/`Connection` headers for `/socket.io`, raise `client_max_body_size` to
  the upload cap, set `X-Forwarded-Proto` (used for secure cookies).
* **Scaling limits**: presence and typing are Redis-backed; message fan-out is per-room. Group mesh calls are
  capped at 4 — beyond that an SFU (LiveKit/mediasoup) must be configured via `CallTransport`.
