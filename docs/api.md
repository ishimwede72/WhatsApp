# API Specification — WhatsApp Messenger

Base URL: `/api`. All endpoints are Next.js route handlers (Node runtime) wrapped by `withApi()` in
`lib/api/handler.ts`. The full endpoint table is in `docs/routes.md` §REST; this file defines the contract
every endpoint obeys.

## Response envelope

```json
{ "data": { }, "error": null, "meta": { "nextCursor": "…", "hasMore": true } }
{ "data": null, "error": { "code": "validation_failed", "message": "…", "fields": { "email": "Invalid email" } } }
```

* `data` is the DTO (never a raw database row; mappers strip `password_hash`, `token_hash`, internal flags).
* `meta` appears only for collections and carries cursor pagination info.
* Errors always include a stable `code`; `fields` only for `400/422`. Stack traces never leave the server.

## Status codes

| Code | Meaning |
| --- | --- |
| 200 | OK (read, update) |
| 201 | Created (with `Location` header for resources) |
| 204 | No content (delete, idempotent toggles) |
| 400 | Malformed request / validation failed |
| 401 | No or expired session |
| 403 | Authenticated but not allowed (role/membership/privacy) |
| 404 | Missing or not visible to this user |
| 409 | Conflict (duplicate contact, handle taken, already participant) |
| 413 | Payload too large |
| 422 | Semantically invalid (bad status transition, e.g. ending an ended call) |
| 423 | Locked (two-step verification required) |
| 429 | Rate limited (with `Retry-After`) |
| 500 | Internal error (`requestId` logged) |
| 503 | Dependency unavailable (e.g. AI provider not configured where required) |

## Conventions

* **Pagination**: cursor-based. `?limit=30&before=<iso,id>` or `?after=<iso,id>`; response `meta.nextCursor`.
  Offset pagination exists only on admin-style list endpoints that need page numbers.
* **Filtering**: explicit typed query params per endpoint (e.g. `?filter=unread|groups|archived`, `?type=photo`,
  `?from=2026-01-01&to=2026-02-01`, `?senderId=…`). Unknown params are rejected (400), not ignored.
* **Sorting**: documented default per endpoint; `?sort=recent|oldest|name|size` where meaningful.
* **Idempotency**: sends accept `clientNonce`; toggles (mute, star, pin, follow, react) are idempotent.
* **Auth**: session cookie. Mutating requests must have same-origin `Origin`. Socket endpoints use the ticket.
* **Rate limits**: per table in `docs/security.md` §4; headers `X-RateLimit-Limit/Remaining/Reset`.
* **Uploads**: `multipart/form-data`, streamed, max sizes enforced before buffering to disk.

## Auth endpoints (detail)

| Endpoint | Body / query | Success | Notes |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `{ name, email?, phone?, password, acceptTerms }` | `201 { user }` + cookie | email *or* phone required; sends verification token |
| `POST /api/auth/login` | `{ identifier, password, remember }` | `200 { user }` or `423 { challengeId }` | generic failure message |
| `POST /api/auth/verify` | `{ challengeId? , target, code, purpose }` | `200 { verified: true }` | marks email/phone verified |
| `POST /api/auth/recover` | `{ identifier, token?, password? }` | `202` always on request | consumes token when `token` present |
| `POST /api/auth/refresh` | – | `200 { expiresAt }` | rotates token hash |
| `GET  /api/auth/session` | – | `200 { user, session, device }` | used by the app shell |

## Example

```http
GET /api/messages?conversationId=8f0c…&limit=30&before=2026-12-10T09:14:00.000Z,6f1a…
200
{
  "data": [
    { "id": "…", "conversationId": "…", "sender": { "id": "…", "name": "Amina" },
      "type": "text", "content": "See you at 4", "createdAt": "2026-12-10T09:12:41.000Z",
      "reactions": [{ "emoji": "👍", "count": 2, "reacted": true }],
      "receipts": { "delivered": 2, "read": 1 }, "isStarred": false }
  ],
  "error": null,
  "meta": { "nextCursor": "2026-12-10T09:12:41.000Z,6f1a…", "hasMore": true }
}
```

Errors are documented next to each endpoint in the in-app reference at `/docs/api` (generated from the same
Zod schemas the handlers use).
