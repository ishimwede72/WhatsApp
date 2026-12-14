# WhatsApp Messenger

A full-stack, WhatsApp-inspired messaging platform: real-time chat, groups, status updates, channels,
communities, voice/video calls, media sharing and a complete account/privacy/security surface.

Built with **TypeScript**, **React 19 + Next.js 15 (App Router)**, **Tailwind CSS 4**, **Zustand**,
**PostgreSQL** (plain `pg`, no ORM), **Socket.IO**, **WebRTC**, **Zod**, **Vitest** and **Docker**.

> **Independence.** This is an original implementation: its own logo mark, palette, copy and code.
> It contains no WhatsApp/Meta assets, and none of the code is derived from theirs. "WhatsApp" here is
> the product name used in the specification this project implements; the app is not affiliated with,
> endorsed by, or a clone of Meta's product.
>
> **Encryption honesty.** Messages are encrypted in transit (TLS) and at rest (database/storage level),
> but this project does **not** implement end-to-end encryption and does not claim to. See
> [`docs/security.md`](docs/security.md) §6 for the exact boundary.

---

## What is actually implemented

Everything below was executed in this workspace; see [Verification](#verification) for the commands
and their output. `docs/feature-status.md` is the authoritative, per-feature tracker.

| Area | State |
| --- | --- |
| Auth: register, login, logout, session rotation, verification codes, password recovery, two-step PIN, device linking (QR + pairing code) | working |
| Onboarding: profile, avatar, contact import, preferences | working |
| Direct + group conversations, pinned/archived/favourite/muted, themes, disappearing messages | working |
| Real-time messaging over Socket.IO: delivery, read receipts, typing, presence, reactions, edits, deletes | working |
| Message features: reply threads, forwards, pins, stars, attachments, scheduled messages | working |
| Contacts: add, import, favourite, block/unblock, report, per-contact safety | working |
| Groups: roles (owner/admin/member), invites, permissions, polls, events, member management | working |
| Status updates: text/image/video, privacy audiences, viewers, reactions, replies, expiry worker | working |
| Channels: create, follow, post updates/polls/media, reactions, analytics, categories | working |
| Communities: create, join, announcements, sub-groups, polls, events, members, admins | working |
| Calls: 1:1 and mesh group calls (≤4) over WebRTC, call links, waiting room, history | working (needs STUN; TURN for NAT) |
| Media: upload with magic-byte sniffing, quota, signed URLs, viewer, storage manager | working |
| Search: global, in-chat, messages, people, groups, channels, communities, media | working |
| Business: profile, catalogue, categories, products | working |
| Assistant: persisted conversations with an honest "not configured" reply | working; provider needs `AI_*` |
| Settings: profile, privacy (8 audiences), security, notifications, chats, storage, accessibility, language, account/data export | working |
| ~236 application pages / 301 manifest routes, error/not-found/offline/maintenance pages | working |

### Deliberately not implemented (and marked as such in the UI)

* **End-to-end encryption** — needs a reviewed protocol; not claimed, not faked.
* **Web Push / production email+SMS** — needs VAPID keys and SMTP/SMS credentials. The dev "outbox"
  writes codes to `var/outbox` and returns `devCode` only when `NODE_ENV !== 'production'`.
* **SFU group calling (>4)** — mesh only; beyond 4 participants a real SFU must be configured.
* **Passkeys (WebAuthn)** — page exists with a `ComingSoon` note; no credential storage is shipped.
* **Playwright browser E2E** — the browser CDN is unreachable in this sandbox, so those specs are
  written but not executed. The HTTP + socket suites are the executed evidence.

---

## Quick start

```bash
cp .env.example .env
npm install

npm run db:dev        # PGlite wire-protocol Postgres on 127.0.0.1:5432 (no Docker needed)
npm run db:migrate    # applies lib/db/migrations/*.sql
npm run db:seed       # demo people, chats, statuses, channel, community, calls

npm run dev           # Next + Socket.IO on http://localhost:3000
```

Demo sign-in: **amina@oryxchat.dev** / **OryxDemo!234**
(also `kwame@`, `leila@`, `tomas@`, `nadia@`, `yusuf@` with the same password).

To point at a real Postgres/Supabase instead, set `DATABASE_URL` (and `DATABASE_SSL=require` for
Supabase) and skip `npm run db:dev`.

### Production

```bash
npm run build
NODE_ENV=production node --import tsx server.ts
```

`server.ts` serves both the Next app and Socket.IO on one port, plus `/api/health`. Docker and
Compose files are included (`docker compose up` brings up app + Postgres + Redis).

---

## Verification

All of these were run in this workspace; the output is summarised here and reproducible.

| Command | Result |
| --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | 0 errors |
| `npx next lint` | no warnings or errors |
| `npm run build` (`next build`) | compiled successfully; 117/117 static pages generated |
| `npx vitest run` | **54 passed / 54** (unit + integration + socket contracts) |
| `node --import tsx scripts/smoke.ts` | **100 REST checks, 0 failures** |
| `node --import tsx scripts/check-routes.ts` | 301 manifest routes, 0 missing |
| `node --import tsx scripts/check-pages.ts` | 235 page requests, 0 failures |

`scripts/check-pages.ts` renders every page route in `docs/routes.md` against a running server with a
real session, filling dynamic segments from live API data, and additionally asserts that an unknown URL
returns a 404 page rather than crashing.

Test layout:

* `tests/unit/*` — pure functions (formatting, cursors, ids, time) and every Zod boundary schema.
* `tests/integration/api.test.ts` — spawns the server and exercises auth, authorization failures,
  messaging idempotency, settings persistence, business CRUD, search scoping and the assistant.
* `tests/socket/messaging.test.ts` — socket ticket auth, cross-user delivery, receipts, and refusal to
  subscribe a non-participant.
* `tests/e2e/*` — Playwright specs, **not executed** here (browser downloads blocked).

---

## Project layout

```
app/            App Router pages (public, auth, onboarding, /app shell) and REST routes under app/api
components/     design-system primitives, layout shell, and feature components
lib/
  api/          request wrapper, error envelope, rate limiting, response helpers
  auth/         password hashing, session + socket tickets
  db/           pg pool and SQL migrations
  services/     all business logic and SQL (users, conversations, messages, groups, …)
  realtime/     Socket.IO server, room rules, typed events
  validation/   Zod schemas shared by API and forms
  utils/        formatting, cursors, ids, time
stores/         Zustand stores
scripts/        migrate, seed, dev, worker, smoke, check-routes, check-pages
docs/           architecture, database, routes, API, sockets, security, testing, UI, deployment
tests/          unit, integration, socket, e2e
```

## Documentation

* [`docs/architecture.md`](docs/architecture.md) — decisions, constraints, request lifecycle
* [`docs/database.md`](docs/database.md) — schema, indexes, demo data
* [`docs/routes.md`](docs/routes.md) — the route manifest (every entry has a real file)
* [`docs/api.md`](docs/api.md) — REST contract and error envelope
* [`docs/socket-events.md`](docs/socket-events.md) — realtime event contract
* [`docs/security.md`](docs/security.md) — threat model and encryption boundary
* [`docs/testing.md`](docs/testing.md) — what runs where
* [`docs/ui-design-system.md`](docs/ui-design-system.md) — tokens, components, layouts
* [`docs/deployment.md`](docs/deployment.md) — environments, Docker, operations
* [`docs/feature-status.md`](docs/feature-status.md) — implemented / partial / not supported

## License

MIT — see [`LICENSE`](LICENSE).
