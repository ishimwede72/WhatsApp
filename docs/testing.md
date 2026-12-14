# Development Roadmap & Testing Plan — WhatsApp Messenger

Mapped to the specification's phases (Part 20). Each phase lists concrete deliverables, the files that
prove them, and the verification gate that must pass before moving on.

## Phase 0 — Repository inspection ✅
Audit recorded in `docs/architecture.md` §1. Greenfield repo; nothing to preserve. Environment probes
changed two decisions (data layer, dev database) — both disclosed.

## Phase 1 — Research & architecture ✅ (this plan)
`docs/architecture.md` (layers, identity, realtime, calls, media, limits), `docs/routes.md` (236 routes +
65 endpoints), `docs/database.md` (tables, indexes, invariants), `docs/socket-events.md` (contract),
`docs/security.md` (threat surface), `docs/ui-design-system.md` (tokens + layouts + visual research table).

## Phase 2 — Foundation
* `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind` (v4 via PostCSS), `postcss.config.mjs`,
  `.eslintrc`/`eslint.config.mjs`, `prettier`, `.env.example`, `lib/env.ts` (Zod-validated config).
* `server.ts` (custom HTTP server: Next handler + Socket.IO), `scripts/pglite-server.ts` (dev database),
  `lib/db/migrations/*`, `scripts/seed.ts`.
* `Dockerfile`, `docker-compose.yml` (postgres + redis + app), `vitest.config.ts`, `playwright.config.ts`.
* **Gate:** `npm run typecheck`, `npm run lint`, `npm run db:migrate`, `npm run db:seed` all pass; dev server
  boots and serves `/`.

## Phase 3 — Design system & shell
* Tokens in `app/globals.css`; primitives in `components/ui/*`; `AppShell`, `NavigationRail`, `Sidebar`,
  `PageHeader`, `Toaster`, `CommandPalette`.
* **Gate:** unit tests for token contrast + primitive a11y smoke; shell renders at 3 breakpoints (DOM assertions).

## Phase 4 — Routes & page skeletons
* All 236 route files, grouped layouts (`(auth)`, `(onboarding)`, `(app)`, `(system)`), `loading.tsx`,
  `error.tsx`, `not-found.tsx`, metadata.
* **Gate:** a route-manifest test walks `app/` and asserts every declared route resolves to a distinct page
  module with a heading; unknown dynamic ids render `not-found`.

## Phase 5 — Authentication & users
Services: `auth`, `users`, `devices`, `sessions`. Endpoints: `/api/auth/*`, `/api/users/*`, `/api/devices*`.
Forms with React Hook Form + Zod. **Gate:** integration tests for register/login/logout/refresh/verify/reset,
2FA challenge, session expiry, device revoke; every auth page produces a real state change.

## Phase 6 — Core messaging
Services: `contacts`, `conversations`, `messages`. Socket: send/ack/receipts/typing/presence/edit/delete/react.
Cursor pagination, optimistic UI with rollback, virtualised list. **Gate:** integration tests (DB-level
ordering, idempotent nonce, unauthorized access rejected) + socket contract tests (two authenticated clients,
membership enforcement, receipt emission).

## Phase 7 — Groups, status, channels, communities
Services + endpoints + pages for all four modules, including permissions, invite links, polls, events, viewers.
**Gate:** integration tests per module; role enforcement tests (non-admin cannot remove members, etc.).

## Phase 8 — Calling & media
`lib/webrtc` client hook + `call:*` events; upload pipeline with local/S3 adapters, signed URLs, thumbnails.
**Gate:** media integration tests (MIME spoofing rejected, quota enforced, unauthorized download 403);
call state machine unit tests; signalling integration test over two sockets.

## Phase 9 — Settings, privacy, search, advanced
Privacy enforcement in serialisers (tested), notification prefs, themes, storage manager, search service with
filters, custom lists, scheduled messages, business catalog, AI module with provider interface.
**Gate:** privacy tests (hidden last-seen is absent from payloads), search relevance/filters, scheduled-message
worker test.

## Phase 10 — Testing & security hardening
Full Vitest suite, socket suite, Playwright specs authored, `npm audit` review, ESLint security rules,
manual pass over the checklist in `docs/security.md`.

## Phase 11 — Documentation & release
`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `.env.example`, the ten `docs/` files, feature tracker.

---

## Testing plan (what runs where)

Tests run against the **same dev database** the app uses (`npm run db:dev`, PGlite over the Postgres wire
protocol). They seed nothing themselves — `npm run db:seed` provides the demo people and chats they assert on.

| Suite | Runner | Location | Status in this sandbox |
| --- | --- | --- | --- |
| Unit: formatting, cursors, ids, time, every Zod boundary schema | Vitest | `tests/unit` | ✅ 31 tests passing |
| Integration: HTTP against a spawned server (auth, authorization failures, messaging, settings, business, search, assistant) | Vitest | `tests/integration` | ✅ 20 tests passing |
| Socket: two authenticated clients against the real server | Vitest + `socket.io-client` | `tests/socket` | ✅ 3 tests passing |
| REST smoke: 100 endpoints in order, one line per check | `script` | `scripts/smoke.ts` | ✅ 100 checks, 0 failures |
| Route manifest: every route in `docs/routes.md` has a real file | `script` | `scripts/check-routes.ts` | ✅ 301 routes, 0 missing |
| Page render: every page route rendered with a real session | `script` | `scripts/check-pages.ts` | ✅ 235 requests, 0 failures |
| E2E: browser journeys | Playwright | `tests/e2e` | ⛔ browser download blocked here; run in CI |

Run order that matches CI:

```bash
npm run typecheck && npx next lint && npm run build
npx vitest run
node --import tsx scripts/check-routes.ts
NODE_ENV=production node --import tsx server.ts &   # or npm run dev
BASE=http://127.0.0.1:3200 node --import tsx scripts/smoke.ts
BASE=http://127.0.0.1:3200 node --import tsx scripts/check-pages.ts
```

Integration and socket suites spawn their own server on ports 3112 and 3111, so they can run while a dev
server occupies 3000. Both suites need `scripts/pglite-server.ts` (or a real Postgres) reachable at
`DATABASE_URL`.

No test is marked passing here without having been executed; see `docs/feature-status.md` for the mapping
from test to feature.
