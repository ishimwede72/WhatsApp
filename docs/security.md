# Security Model — WhatsApp Messenger

This document states exactly what is and is not protected. No claim in the UI may exceed it.

## 1. Authentication

| Control | Implementation |
| --- | --- |
| Password hashing | **Argon2id** (`@node-rs/argon2`, m=19456 KiB, t=2, p=1) with per-user random salt. Constant-time verification. |
| Password policy | ≥ 10 chars, not in a small common-password list, no equality with email/phone. Server-side only trust. |
| Session tokens | 32 random bytes (base64url), stored **SHA-256 hashed**; comparison via hash lookup. |
| Cookie | `oryx_session`, `HttpOnly`, `Secure` (when `APP_URL` is https), `SameSite=Lax`, `Path=/`, 30-day sliding expiry. |
| Session fixation | New token on login, 2FA completion and device link; old token revoked. |
| Logout | Revokes the row server-side (not just a cookie clear). |
| Brute force | Per-IP and per-account rate limits (5 login attempts / 15 min); progressive delay; failures audit-logged. |
| Enumeration | Registration, recovery and verification return generic responses; recovery always answers "if the account exists…". |
| Two-step verification | 6-digit PIN hashed with Argon2id + optional recovery email; challenge token valid 10 min, max 5 attempts. |
| Verification codes | 6 digits, hashed at rest, 10-minute TTL, single use, max 5 attempts, resend cooldown 60 s. |
| Device linking | 8-char base32 code / QR payload, 2-minute TTL, single use, must be approved by an authenticated device. |

## 2. Authorization

* Resource checks live in `lib/services/*` (`assertConversationMember`, `assertGroupAdmin`, `assertOwner`,
  `assertChannelAdmin`, `assertCommunityAdmin`, `assertCallParticipant`). Both REST handlers and socket
  handlers call them — there is no second, weaker path.
* Route groups are protected in `app/(app)/layout.tsx` (server component: `requireUser()`), so a page cannot
  render before its guards run. Object-level checks still run per request.
* Socket room joins are authorized (see `docs/socket-events.md`); clients never specify a room name.
* Admin-only mutations are re-checked server-side even if the UI hides the control.

## 3. Input & output safety

* **Validation**: every request body, query string and path param is parsed by a Zod schema
  (`lib/validation/*`). Unknown keys are stripped, not merged.
* **SQL injection**: every query uses `pg` parameter placeholders (`$1`, `$2`, …) — no string interpolation; identifiers that must be dynamic (sortable columns) come from a hard-coded allowlist.
  templates with bound values, and never interpolates user strings.
* **XSS**: React escaping is the default; no `dangerouslySetInnerHTML` anywhere (a lint rule enforces it).
  Rich text is limited to a fixed allowlist and rendered as structured nodes, never HTML. Message content
  is length-limited (8 000 chars) and control characters stripped.
* **CSRF**: state-changing requests require `Origin`/`Sec-Fetch-Site` to match the app origin; the session
  cookie is `SameSite=Lax`; API routes reject `text/plain` bodies.
* **Unsafe redirects**: `?next=` is validated to be a same-origin relative path.
* **Upload validation**: MIME allowlist + magic-byte sniffing (`file-type`), per-type and per-user size caps,
  extension never derived from the client name, storage keys are server-generated UUIDs.
* **Response hygiene**: errors return a stable code, never a stack trace or SQL fragment. Request IDs let an
  operator correlate logs.

## 4. Rate limiting

| Scope | Limit |
| --- | --- |
| Auth (login/register/recover/verify) | 5 / 15 min / IP, 10 / hour / account |
| Sends (messages) | 60 / min / user, 30 / 10 s / socket |
| Uploads | 30 / hour / user, 25 MB per file (images 10 MB) |
| Search | 60 / min / user |
| Calls (new) | 20 / hour / user |
| Global API | 600 / min / IP |

Backed by Redis counters when `REDIS_URL` is set; otherwise an in-process LRU with the same interface.

## 5. Media access

* Files live outside the DB (local disk in dev, S3-compatible in prod) under opaque keys.
* All reads pass through `/api/media/[id]/download`, which authorizes the caller (owner, conversation member
  or channel follower) and returns a **short-lived signed URL** (5 min) for local storage, or an S3 pre-signed
  GET. Keys are not guessable and directory traversal is impossible (keys are UUID-based).
* Every successful read writes a `media_access` row. Deletes are soft for 24 h, then purged by the worker.

## 6. Encryption boundaries — read this carefully

| Layer | Status |
| --- | --- |
| Transport | TLS 1.2+ terminated at the reverse proxy in production (dev is plain HTTP on localhost). |
| Passwords / tokens / verification codes | Hashed (Argon2id / SHA-256). |
| Database at rest | Relies on the database provider's disk encryption (documented, not implemented by us). |
| Object storage at rest | Relies on the S3 provider's SSE configuration. |
| **End-to-end encryption of messages** | **NOT implemented.** Message text is stored in plaintext columns readable by the server. |
| Calls | WebRTC DTLS-SRTP media encryption (mandatory transport encryption, not E2EE-with-verification). |

We do not display a "end-to-end encrypted" badge, and no documentation claims one. Adding true E2EE would
require a reviewed protocol (e.g. Signal/MLS) and a key-management design; that is out of scope here and is
tracked as `NOT SUPPORTED` in `docs/feature-status.md`.

## 7. Privacy controls that actually affect server behaviour

* `last_seen`, `online`, `profile_photo`, `about`, `status` audiences are evaluated server-side before
  serialisation (`getPublicProfile` in `lib/services/users.ts`, and the audience check in
  `listStatusFeed`/`getStatus`). A hidden field is omitted from the payload, not merely blurred.
* `read_receipts = false` suppresses `message:read` emission to other participants and hides *their* ticks
  symmetrically (matching WhatsApp's model) — documented in the settings UI so the trade-off is explicit.
* Blocking is enforced in message delivery, status audience, call initiation and search results.
* `disappearing_seconds` deletes message content (keeps a tombstone) via the job worker after the TTL.

## 8. Audit logging

Login success/failure, logout, password change, 2FA change, device link/revoke, privacy changes, account
deletion request, admin actions (member removal, permission change), report submissions. Stored in
`audit_logs` with IP + user agent; visible to the user in `/app/settings/security`.

## 9. Secrets

* All secrets come from env (`lib/env.ts`, Zod-validated at boot). The app refuses to start in production
  with missing `SESSION_SECRET` / `SOCKET_TICKET_SECRET`.
* `.env` is git-ignored; `.env.example` contains placeholders only.
* Nothing sensitive is logged; the logger redacts `password`, `token`, `authorization`, `cookie`, `code`
  keys recursively.

## 10. Known gaps (tracked, not hidden)

1. No E2EE for messages.
2. No WebAuthn server verification in this sandbox if `@simplewebauthn` cannot be installed — the UI feature
   degrades with an explicit "not available in this deployment" state.
3. Password-reset and verification e-mail/SMS are delivered through a dev provider writing to
   `var/outbox`; production requires `SMTP_URL` / SMS provider configuration.
4. TURN credentials are operator-supplied; without them, calls across symmetric NAT fail (reported honestly
   by the call UI).
5. TOTP-style authenticator apps are not implemented; 2FA uses a PIN + recovery email (documented).
