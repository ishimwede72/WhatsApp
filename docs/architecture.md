# Architecture — WhatsApp Messenger

> Product name: **WhatsApp Messenger** (a spec-driven, independent implementation: the product name follows the
> specification, while logo, palette, copy and code are original and contain no proprietary third-party assets. It is
> not affiliated with, endorsed by, or a clone of Meta's WhatsApp).
> Repository name stays `WhatsApp` for continuity.

---

## 1. Phase 0 audit (repository inspection)

### 1.1 What existed before this work

| Item | Finding |
| --- | --- |
| Files in repo | `README.md` (3 lines of description), `LICENSE` (MIT, 2026) |
| Branches | `main` at `e6f73de` ("Initial commit"), session branch `arena/1ca3ebf8-whatsapp` |
| Framework | none |
| Dependencies | none (`package.json` absent) |
| Frontend | none |
| Backend | none |
| Database | none |
| Existing functionality | none |
| Broken functionality | n/a |
| Existing assets | none (only MIT boilerplate) |

**Conclusion:** this is a **greenfield build**. There is no working code to preserve, and therefore no
regression risk in choosing the project foundation.

### 1.2 Sandbox / runtime constraints discovered (these drive real architectural decisions)

These were verified empirically in this environment before choosing the stack, not assumed:

| Probe | Result | Consequence |
| --- | --- | --- |
| `docker` | not installed | Docker/Compose files are authored for deployment, but development cannot rely on them |
| `postgres` / `redis-server` binaries | not installed, `apt` has no package index for them | cannot run native Postgres or Redis here |
| `binaries.prisma.sh` | **blocked** (TLS handshake fails; engine download impossible) | Prisma **client generation/migrate cannot run in this sandbox** (Prisma ships its schema engine as a downloaded binary) |
| `@electric-sql/pglite` (Postgres 18 compiled to WASM) | ✅ works | real Postgres semantics (UUIDs, FKs, JSONB, arrays, window functions) in-process, no server needed |
| `@electric-sql/pglite-socket` 0.3.3 + `pglite@0.5.10` | ✅ works — speaks the Postgres wire protocol; verified with `pg` (`select version()` → `PostgreSQL 18.6 (PGlite 0.5.10)`) | any `pg`-based client/ORM can talk to it over TCP |
| `node`, `npm`, `yarn` | Node 22.22, npm 10.9.8 | modern runtime, ESM fine |
| Playwright browser CDN | **blocked** (and no browsers installed) | real-browser E2E cannot download browsers here; see §7 testing |
| Outbound network | only GitHub API/codeload, npm registry, PyPI | no SMTP / S3 / AI provider / TURN service reachable — all such integrations must be pluggable + documented |
| Machine | 2 vCPU, 3.9 GB RAM, 20 GB disk | keep the dev toolchain lean; avoid Next.js Turbopack + Prisma binaries + browsers simultaneously |

### 1.3 Data layer: plain `pg` + hand-written SQL

The data layer is **`pg` (node-postgres) with hand-written SQL** and plain `.sql` migrations in
`lib/db/migrations/`. No ORM is used: no Prisma, no Drizzle. Reasons, in order:

* The ORM requirement in the spec could not be satisfied honestly in this sandbox (Prisma's
  `generate`/`migrate` need a `schema-engine` binary from the unreachable `binaries.prisma.sh`);
  rather than ship a second unreviewed ORM, the project uses the driver directly.
* Every query is parameterised (`$1, $2, …`) and reviewed; the schema is plain SQL that can be read,
  diffed and applied by hand with `psql` or `npm run db:migrate`.
* It works unchanged against **Supabase**, managed Postgres, or the in-process PGlite dev server —
  anything that speaks the Postgres wire protocol.

Type safety at the boundary is provided by **Zod** schemas in `lib/validation/schemas.ts` plus explicit
row types in `lib/services/*`. Row mapping (snake_case → camelCase) happens once per service.

---

## 2. Target architecture (what gets built)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Next.js 15 (App Router, TypeScript, RSC)                    browser      │
│  route groups: (auth) (onboarding) (app) api/docs                        │
│  Tailwind design tokens · Lucide icons · Zustand stores · Zod schemas    │
└───────────────┬───────────────────────────────┬──────────────────────────┘
                │ fetch (same-origin REST)      │ socket.io-client (WS)
┌───────────────▼───────────────────────────────▼──────────────────────────┐
│ Next.js route handlers  /api/**            custom HTTP server (server.ts) │
│  auth · contacts · conversations ·         Socket.IO + Redis adapter      │
│  messages · groups · status · channels ·   presence · typing · receipts   │
│  communities · calls · media · search ·    call signalling · broadcast    │
│  notifications · settings · devices                                      │
└───────────────┬───────────────────────────────┬──────────────────────────┘
                │ pg + hand-written SQL         │ Redis (ioredis) or in-mem fallback
┌───────────────▼────────────────┐   ┌──────────▼───────────────────────────┐
│ PostgreSQL                     │   │ Redis: presence keys, rate limits,   │
│  (dev: PGlite wire server)     │   │ pub/sub fan-out, typing throttle     │
│  (prod: real PostgreSQL 16+)   │   │ (dev fallback: process-local adapter)│
└───────────────┬────────────────┘   └──────────────────────────────────────┘
                │
       object storage adapter: local disk (dev, signed URLs) → S3-compatible (prod)
```

### 2.1 Why a custom Node server (`server.ts`) instead of Next's default dev server

Socket.IO needs a long-lived HTTP server it can attach to. With Next 15 the supported pattern is a
custom server that hands requests to the Next request handler and mounts `/socket.io`. This also gives
us one place for: socket authentication (session cookie / JWT), room authorization, Redis adapter
wiring, graceful shutdown, and structured logging.

### 2.2 Layering (dependency direction is one-way)

```
app/ (pages, layouts)  ─┐
components/ (UI)       ─┤→ lib/api-client, lib/socket-client, stores/
                       │
app/api/**/route.ts ───┤→ lib/api/handler (auth, zod, rate limit, envelope, errors)
                       │→ services/* (business rules, transactions)
                       │→ lib/services/* (SQL via pg)
                       └→ lib/realtime/emit (typed socket emitters)
```

Rules:

* route handlers never contain business logic beyond: authenticate → validate → call service → serialise;
* services never touch `request`/`response`; they take a typed actor (`AuthContext`) and inputs;
* every response uses the same envelope (`{ data, error, meta }`) and the same error taxonomy;
* authorization lives in services (`assertMember`, `assertAdmin`, …) so REST and sockets share it.

### 2.3 Identity, sessions, and "linked devices"

* Passwords: **Argon2id** (`@node-rs/argon2`) — memory-hard, per-password salt, tunable cost.
* Sessions: opaque random 32-byte token, stored **hashed (SHA-256)** in `sessions`, delivered in an
  `HttpOnly; Secure; SameSite=Lax` cookie. Server-side revocation = delete row.
* `devices` are user-visible sessions ("WhatsApp Web" style) with name/OS/IP/last-seen. Revoking a device
  deletes its sessions. QR device-link flow creates a new session after a short-lived, single-use link
  token is approved by an already-authenticated device.
* Every protected route handler and every socket connection resolves the same `AuthContext`.
* Two-step verification: additional 6-digit challenge after password, backed by `security_settings`.

### 2.4 Real-time engine

* One authenticated socket per tab: `io('/', { auth: { token } })` where token is a short-lived
  socket ticket (HMAC-signed, 60 s TTL) minted by `POST /api/auth/socket-ticket`; the long-lived
  session cookie is never handed to the client as a readable value.
* Rooms: `user:{userId}` (all of a user's sockets) and `conversation:{id}`. A socket may join a
  conversation room **only** through a server-side membership check; the client never names a room.
* Writes go through services, then `emitToConversation()` → Redis adapter → all instances.
* Presence: Redis hash `presence:{userId}` with last-seen timestamp and socket count; `user:online` /
  `user:offline` emitted only when the count transitions 0↔1. Typing indicators are throttled (1.5 s)
  and never persisted.
* Delivery/read: `message_receipts` rows; ack-based delivery (`message:delivered`) and read
  (`message:read`) with monotonic `lastReadAt` per participant.
* Offline users: Fire-and-catch-up. The DB is the source of truth; on reconnect the client fetches
  messages `after: lastCursor`. No in-memory queue pretending to be durable.

### 2.5 WebRTC calling

* Signaling over the authenticated socket (`call:signal` carrying SDP/ICE), call lifecycle events per
  the spec, plus a `calls` row that is the source of truth for state.
* 1:1 calls: direct peer connection (mesh of 2).
* Group calls: **mesh up to 4 participants** in this implementation, with an explicit, honest UI note
  ("group calls are mesh-limited in this deployment; an SFU is required beyond 4 participants").
  The `Call` model carries `topology` so an SFU (LiveKit/mediasoup) can be swapped in via the
  `CallTransport` interface without schema changes.
* ICE servers come from env (`STUN_URLS`, `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`). Without a
  TURN server, connections across symmetric NAT will fail; the UI reports ICE failure instead of
  showing a fake "connected" state.
* Nothing claims end-to-end encryption. Media is DTLS-SRTP (WebRTC mandatory); messaging is
  TLS-in-transit + at-rest DB/storage encryption, explicitly **not** E2EE (see `docs/security.md`).

### 2.6 Media pipeline

* `POST /api/media/upload` — multipart, streamed, size + MIME + magic-byte validated, quota checked.
* Storage adapter (`lib/storage`): `LocalDiskAdapter` (dev; files under `var/uploads`, served through
  authorized route handlers with short-lived signed URLs) and `S3Adapter` (prod; pre-signed PUT/GET).
* Images: `sharp` thumbnails + blurhash; videos: poster frame via `ffmpeg` **if available** (adapter
  degrades gracefully and records `processingState` rather than lying).
* Downloads always pass through an authorization check (`media_access` log row).

### 2.7 Caching and background work

* Redis: rate-limit counters, presence, unread counters cache, typing throttle, socket adapter.
* `lib/queue`: a Postgres-backed job table + in-process worker (`jobs` table, `SELECT … FOR UPDATE
  SKIP LOCKED`) for media processing and scheduled-message dispatch. No Redis-queue dependency, so the
  app runs with a single Postgres. Redis is used where it is genuinely the right tool.

---

## 3. Module map

```
app/
  (marketing)  /                 landing / redirects
  (auth)       /auth/**          login, register, verify, recovery, device link
  (onboarding) /onboarding/**    profile, avatar, contacts, preferences
  (app)        /app/**           shell: rail + sidebar + workspace
  api/**                         65 REST endpoints
  docs/**                        in-app API reference (satisfies route-manifest docs rule)
components/
  ui/           design-system primitives (button, input, dialog, sheet, menu, toast, …)
  layout/       app shell, navigation rail, sidebars, settings layout
  chat/         conversation workspace, composer, message list/bubble, threads
  social/       status, channels, communities
  call/         call surface, controls, participant tiles
  settings/     shared settings scaffolding (rows, toggles, sections)
lib/
  db/           schema, migrations, client, seeds
  api/          handler wrapper, errors, envelopes, pagination, rate limit
  services/     auth, users, contacts, conversations, messages, groups, status, channels,
                communities, calls, media, notifications, search, settings, devices
  realtime/     server (io init, auth, rooms), emitters, event types
  validation/   zod schemas shared by API + forms
  utils/        dates, formatting, ids, cursors, permissions
stores/         zustand stores (session, chat, ui, call)
tests/          unit, integration, e2e (see docs/testing.md)
prisma/         mirror schema (not executed here)
docs/           this documentation set
```

---

## 4. Request lifecycle (REST)

1. `withApi()` wrapper builds request context: request id, logger, rate-limit bucket.
2. Resolve session → `AuthContext` (401 if required and absent; 403 for role failures).
3. Parse body/query with a Zod schema (422 with field errors).
4. Call service; service enforces resource authorization and runs DB transactions.
5. Emit realtime events (inside the transaction boundary only after commit).
6. Serialise through a DTO mapper — internal fields never leak.
7. Respond `{ data, error: null, meta? }`; unexpected errors become `{ error: { code: "internal_error" } }`
   with the real error logged (never returned).

## 5. Error taxonomy

`400 validation_failed` · `401 unauthenticated` · `403 forbidden` · `404 not_found` · `409 conflict` ·
`413 payload_too_large` · `422 unprocessable` · `429 rate_limited` · `500 internal_error` ·
`503 service_unavailable`.

## 6. Non-goals / honest limits (documented, not hidden)

* No end-to-end encryption for messages.
* No true multi-party SFU calling; mesh capped at 4.
* Push notifications (Web Push) require VAPID keys + a worker; implemented only if keys are configured,
  otherwise in-app + browser Notification API with explicit permission state.
* Email/SMS delivery (verification, recovery) runs through a pluggable `MessagingProvider`; the dev
  provider writes to `var/outbox` and the UI surfaces the code **in development only**.
* AI module uses a `AIProvider` interface; with no key configured the UI says so and stays usable.
* TURN is not bundled; operators must supply credentials for production calls.

## 7. Testing strategy under this sandbox

| Layer | Tool | Status |
| --- | --- | --- |
| Unit (utils, validators, permissions, cursors) | Vitest | runnable here |
| Integration (services + real Postgres via PGlite, API handlers) | Vitest + PGlite | runnable here |
| Socket contract (client↔server over loopback, authenticated) | Vitest + socket.io-client | runnable here |
| E2E browser | Playwright specs authored | **cannot download browsers here** (CDN blocked) — specs are committed and documented as "run in CI"; I will not claim they were executed |

I will report exactly which suites ran and their results in `docs/feature-status.md`.

## 8. Deployment

* Production: Node 22, PostgreSQL 16, Redis 7, S3-compatible bucket, TURN. `docker-compose.yml` +
  multi-stage `Dockerfile` provided.
* Next.js runs with `server.ts` (Node runtime, `output` kept standalone-compatible).
* Migrations: `npm run db:migrate` applies `lib/db/migrations/*.sql` in order (plain SQL is inspectable and reversible by hand).

## 9. Decisions needing your confirmation

1. **`pg` + hand-written SQL instead of an ORM** — every query parameterised and reviewable.
2. **Product name "WhatsApp Messenger"** with an original logo mark, original palette and fictional demo data.
3. **Group calls capped at 4 participants (mesh)** with an honest UI note, until an SFU is configured.
4. **Route handlers are the only data layer for mutations**; pages use RSC reads. No tRPC/GraphQL.

If any of these is unacceptable, tell me now — each has a concrete alternative (e.g. keep Prisma and
accept a non-runnable local build, or ship a marketing-only site, which I would not recommend).
