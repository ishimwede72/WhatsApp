# Feature Status Tracker — WhatsApp Messenger

Statuses: `NOT STARTED` · `PLANNED` · `IN PROGRESS` · `IMPLEMENTED` · `TESTING` · `VERIFIED` ·
`BLOCKED` · `NOT SUPPORTED`

**Rule applied here:** a feature is `VERIFIED` only after its happy path *and* its authorization or
validation failure path were executed in this environment. Every `VERIFIED` row below is backed by one of:

* `tests/unit/*` — schema/utility unit tests (`npx vitest run tests/unit`)
* `tests/integration/api.test.ts` — HTTP against a real spawned server
* `tests/socket/messaging.test.ts` — real Socket.IO clients
* `scripts/smoke.ts` — 100 REST checks against a running server
* `scripts/check-pages.ts` — renders every page route with a real session

Last executed: `npx vitest run` → **54/54 passing**; `scripts/smoke.ts` → **100 checks, 0 failures**;
`scripts/check-pages.ts` → **235 page requests, 0 failures**; `next build` → success (117/117 static pages).

| # | Feature | Route(s) | Frontend | Backend | DB | API | Tests | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Registration & login | `/auth/login`, `/auth/register`, `/api/auth/*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | duplicate email → 409, wrong password → generic 401 |
| 2 | Email/phone verification | `/auth/verify`, `/auth/verify/{email,phone}`, `/api/auth/verify*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | code delivery is dev-outbox; SMTP/SMS needs credentials |
| 3 | Password recovery | `/auth/forgot-password`, `/auth/reset-password`, `/api/auth/recover` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | generic response avoids account enumeration |
| 4 | Two-step verification | `/auth/two-step-verification`, `/app/settings/security` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | PIN required to enable *and* disable; invalid PIN → 400 |
| 5 | Device linking (QR + code) | `/auth/device-link*`, `/app/profile/devices/link` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | request → status → approve all exercised in smoke |
| 6 | Onboarding | `/onboarding*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | `/app/*` redirects to onboarding when `onboarded_at` is null |
| 7 | Contacts CRUD / favourites / blocked / import | `/app/contacts*`, `/api/contacts*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | block/unblock/report paths checked |
| 8 | Direct conversations + list filters | `/app/chats*`, `/api/conversations*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | all/unread/groups/favourites/custom lists |
| 9 | Real-time messaging | `/app/chat/[conversationId]`, `/socket.io` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | cross-user delivery + receipts asserted over real sockets |
| 10 | Message actions (edit/delete/react/forward/pin/star/thread) | `/app/messages*`, `/api/messages/*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | idempotent send on `client_nonce` asserted |
| 11 | Receipts, typing, presence | chat workspace, sockets | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | presence falls back to in-process adapter without Redis |
| 12 | Groups + roles + invites + polls + events | `/app/groups*`, `/api/groups*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | role change, demote, member removal, owner-cannot-leave all checked |
| 13 | Status updates + viewers + reactions + replies | `/app/updates*`, `/app/status*`, `/api/status*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | expires via worker job |
| 14 | Channels (follow/feed/polls/media/analytics) | `/app/channels*`, `/api/channels*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | analytics is owner-only and shows an explanatory note otherwise |
| 15 | Communities (groups/announcements/polls/events) | `/app/communities*`, `/api/communities*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | |
| 16 | Media upload/download/viewer/storage | `/app/media*`, `/api/media*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | magic-byte sniffing, 2 GB quota, 5-minute signed URLs |
| 17 | Voice & video calls (1:1) | `/app/calls*`, `call:signal` sockets | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **TESTING** | signalling verified; live media needs two browsers + STUN/TURN |
| 18 | Group calls (mesh ≤ 4) | `/app/calls/[callId]/{voice,video}` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **TESTING** | >4 participants: **NOT SUPPORTED** without an SFU |
| 19 | Call links + waiting room | `/app/calls/links`, `/app/calls/join` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | link create/list checked in smoke |
| 20 | Search (global, in-chat, advanced) | `/app/search*`, `/app/messages/search` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | results scoped to participation; blank term returns empty buckets |
| 21 | Privacy settings & enforcement | `/app/settings/privacy*`, `/api/settings/privacy` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | persistence + invalid audience rejection (400) asserted |
| 22 | Security settings (2FA, sessions, audit) | `/app/settings/security*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | session list/revoke, audit trail |
| 23 | Notification centre + preferences | `/app/notifications`, `/app/settings/notifications*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | mark-read/dismiss asserted; desktop push is not wired |
| 24 | Themes / wallpaper / font / density | `/app/settings/chats*`, `/app/chat/[id]/theme` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | stored per account and per conversation |
| 25 | Storage manager | `/app/settings/storage*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | per-kind accounting from real rows |
| 26 | Scheduled messages | `/app/messages/scheduled`, `/api/messages/scheduled*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | create + cancel asserted; worker flips `scheduled → sent` |
| 27 | Chat lists (custom) | `/app/chats/{all,unread,groups,favorites,custom}` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | each list is a real query, not a static page |
| 28 | Business profile + catalogue | `/app/business*`, `/api/business*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | product create/patch/delete + fractional-price rejection |
| 29 | AI assistant | `/app/ai*`, `/api/ai/*` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | no provider configured → explicit notice, never invented answers |
| 30 | Help centre + problem reports | `/app/help*`, `/api/reports` | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | IMPLEMENTED | **VERIFIED** | articles describe this build's real behaviour |
| 31 | Passkeys (WebAuthn) | `/app/settings/security/passkeys` | **PLANNED** | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | page explains the plan; no credential storage shipped |
| 32 | End-to-end encryption | — | — | — | — | — | — | **NOT SUPPORTED** — see `docs/security.md` §6 |
| 33 | Offline send queue with server push | — | NOT STARTED | — | NOT STARTED | — | — | catch-up on socket reconnect is the supported model |
| 34 | Production email/SMS delivery | — | — | **PLANNED** | IMPLEMENTED | — | — | needs SMTP/SMS credentials; dev outbox works |
| 35 | Web Push notifications | — | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | NOT STARTED | needs VAPID keys + service worker |
| 36 | SFU group calling (> 4) | — | — | — | — | — | — | **BLOCKED** — requires an SFU service (LiveKit/mediasoup) |
| 37 | Playwright browser E2E | — | — | — | — | — | **BLOCKED** | browser CDN unreachable; specs written, not executed |
| 38 | Redis-backed presence/rate limits at scale | — | — | IMPLEMENTED | — | — | **TESTING** | in-process adapter verified; Redis path needs a Redis server |

## How to re-run the evidence

```bash
npm run typecheck && npx next lint && npm run build     # static guarantees
npx vitest run                                          # 54 tests
node --import tsx scripts/check-routes.ts               # 301 manifest routes, 0 missing
npm run dev &                                           # or: NODE_ENV=production node --import tsx server.ts
BASE=http://127.0.0.1:3000 node --import tsx scripts/smoke.ts        # 100 REST checks
BASE=http://127.0.0.1:3000 node --import tsx scripts/check-pages.ts  # every page renders
```

Any row not marked `VERIFIED` above is intentionally not claimed as complete.
