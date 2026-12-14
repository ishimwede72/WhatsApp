# Socket.IO Event Contract — WhatsApp Messenger

Server implementation: `lib/realtime/server.ts` (mounted at `/socket.io` by `server.ts`).
Shared types: `lib/realtime/events.ts` (imported by client **and** server, so a typo cannot compile).

## Connection & authentication

```ts
const ticket = await POST('/api/auth/socket-ticket'); // { ticket, expiresAt }, 60 s TTL, HMAC
const socket = io('/', { auth: { ticket }, transports: ['websocket', 'polling'] });
```

* The HttpOnly session cookie is **never** exposed to JS. A short-lived signed ticket is minted per
  connection and bound to `{ userId, sessionId, deviceId }`.
* Every connection resolves `AuthContext`; failure closes the socket with `connect_error` before any
  handler is reached (middleware runs first).
* Room joins are server-driven. The client may **request** a conversation subscription; the server checks
  `conversation_participants` and joins `conversation:{id}` itself. Unknown/unauthorized ids produce
  `error:forbidden` and no room join. A user cannot listen to another user's rooms.

Rooms:

| Room | Joined when | Receives |
| --- | --- | --- |
| `user:{userId}` | on connect | `notification:new`, `call:incoming`, `conversation:created/updated`, `status:created`, `group:*` |
| `conversation:{id}` | authorized subscribe | `message:*`, `presence:update` (participants only) |
| `call:{callId}` | participant of an active call | `call:signal`, `call:participant:*`, `call:ended` |

## Client → server events

| Event | Payload | Ack | Authorization |
| --- | --- | --- | --- |
| `conversation:subscribe` | `{ conversationId }` | `{ ok, error? }` | participant |
| `conversation:unsubscribe` | `{ conversationId }` | `{ ok }` | participant |
| `message:send` | `{ conversationId, content, clientNonce, replyToId?, type?, attachmentIds? }` | `{ ok, message?, error? }` | participant, not muted-out |
| `message:typing` | `{ conversationId }` | none | participant (throttled 1.5 s) |
| `message:typing:stop` | `{ conversationId }` | none | participant |
| `message:read` | `{ conversationId, messageIds[] }` | `{ ok, readAt }` | participant |
| `message:delivered` | `{ conversationId, messageIds[] }` | `{ ok }` | participant |
| `call:signal` | `{ callId, targetUserId, data: RTCSessionDescriptionInit \| RTCIceCandidateInit }` | none | both participants in `call:{id}` |
| `call:join` | `{ callId }` | `{ ok, participants, iceServers }` | invited participant |
| `call:leave` | `{ callId }` | `{ ok }` | participant |
| `presence:ping` | `{}` | `{ ok }` | authenticated |

## Server → client events

| Event | Payload | Notes |
| --- | --- | --- |
| `message:new` | `{ message, conversationId }` | sent to all participants except sender's other tabs (sender gets it too, for multi-tab sync) |
| `message:delivered` | `{ conversationId, messageIds, userId, at }` | emitted when a recipient socket acks |
| `message:read` | `{ conversationId, messageIds, userId, readAt }` | suppressed when the reader disabled read receipts |
| `message:edited` | `{ message }` | |
| `message:deleted` | `{ messageId, conversationId, forEveryone }` | |
| `message:reacted` | `{ messageId, conversationId, userId, emoji, action: 'add'\|'remove' }` | |
| `message:typing` / `message:typing:stop` | `{ conversationId, userId, name }` | never persisted |
| `user:online` / `user:offline` | `{ userId, lastSeenAt }` | only on 0↔1 socket transitions |
| `presence:update` | `{ userId, presence }` | batched every 10 s for active conversations |
| `conversation:created` | `{ conversation }` | to each new participant |
| `conversation:updated` | `{ conversationId, patch }` | title, avatar, archive/mute for the acting user |
| `group:created` | `{ group, conversation }` | |
| `group:member:added` / `group:member:removed` | `{ groupId, userId, by }` | |
| `status:created` | `{ status }` | to allowed audience only (privacy filter applied server-side) |
| `status:viewed` | `{ statusId, viewerId }` | to owner only |
| `notification:new` | `{ notification }` | to `user:{id}` |
| `call:incoming` | `{ call, from }` | |
| `call:accepted` / `call:rejected` / `call:ended` | `{ callId, userId, reason? }` | |
| `call:participant:joined` / `call:participant:left` | `{ callId, participant }` | |
| `error` | `{ code, message, requestId? }` | codes mirror the REST error taxonomy |

## Reliability rules

* **Ordering**: the DB is the source of truth. Clients sort by `(created_at, id)`; sockets are a push
  channel, not a log. On reconnect the client fetches `GET /api/messages?after=<lastCursor>`.
* **Idempotency**: `clientNonce` (uuid v4 generated per send attempt) has a unique index; retries after a
  timeout return the original message rather than creating a duplicate.
* **Acknowledgements**: `message:send` uses Socket.IO acks with a 10 s timeout; on timeout the composer
  marks the bubble `pending` and retries with the same nonce (max 3 attempts, exponential backoff).
* **Offline**: undeliverable events are not queued in memory. The recipient's `last_delivered_at` cursor
  lets the client reconcile on reconnect; the sender sees single/double ticks driven by receipts.
* **Expired auth**: sockets carry the ticket expiry; the server disconnects at expiry and the client
  transparently re-mints a ticket and resubscribes (no user-visible interruption unless the session itself
  ended, in which case the app routes to `/auth/session-expired`).
* **Rate limits** per socket: 30 messages / 10 s, 60 typing events / min, 120 signals / min. Exceeding a
  limit returns `error` with `code: "rate_limited"` — never a silent drop.

## Redis adapter

When `REDIS_URL` is set, `@socket.io/redis-adapter` fans out across instances; presence is stored in Redis
(`presence:{userId}` hash). Without Redis, a single-process adapter is used and the same code paths run —
`lib/realtime/presence.ts` is the only module that knows which backend is active, and it exposes
`connected`, `lastSeen`, `transition()` identically.
