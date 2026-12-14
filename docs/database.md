# Database Design — WhatsApp Messenger

PostgreSQL 16+ (verified against PostgreSQL 18 semantics via PGlite in this environment).
Schema lives in plain SQL migrations under `lib/db/migrations/` (`0001_init.sql`, `0002_settings_and_links.sql`,
`0003_scheduled_status_fix.sql`). Access goes through the `pg` pool in `lib/db/index.ts` and the hand-written
queries in `lib/services/*`; there is no ORM (see `docs/architecture.md` §1.3).

Conventions:

* `uuid` primary keys (`gen_random_uuid()`), never sequential integers in URLs.
* `snake_case` identifiers, plural table names.
* `created_at` / `updated_at` (`timestamptz`, default `now()`) on every mutable entity.
* Soft deletion (`deleted_at`) only where history matters (messages, users, media, conversations, statuses).
  Hard deletion elsewhere (reactions, receipts) — deletions that must cascade use `ON DELETE CASCADE`.
* Enumerations are Postgres `CHECK`-constrained `text` columns rather than native enums: migrations stay
  simple and adding a value never locks a type.
* Every foreign key that is queried by has an index; every "list for user" query has a composite index
  whose leading column is the owning user/conversation.

## 1. Entity–relationship overview

```mermaid
erDiagram
  users ||--o| user_profiles : has
  users ||--o{ sessions : opens
  users ||--o{ devices : registers
  users ||--o{ verification_tokens : requests
  users ||--o{ contacts : owns
  users ||--o{ blocked_users : blocks
  users ||--o{ conversation_participants : joins
  conversations ||--o{ conversation_participants : has
  conversations ||--o{ messages : contains
  conversations ||--o| groups : is
  messages ||--o{ message_attachments : carries
  messages ||--o{ message_reactions : receives
  messages ||--o{ message_receipts : tracks
  messages ||--o{ message_edits : revises
  media_files ||--o{ message_attachments : referenced_by
  users ||--o{ statuses : publishes
  statuses ||--o{ status_viewers : viewed_by
  users ||--o{ channels : owns
  channels ||--o{ channel_followers : followed_by
  channels ||--o{ channel_updates : posts
  communities ||--o{ community_members : has
  communities ||--o{ community_groups : links
  groups ||--o{ group_members : has
  conversations ||--o{ calls : hosts
  calls ||--o{ call_participants : includes
  users ||--o{ notifications : receives
  users ||--o| privacy_settings : configures
  users ||--o| user_preferences : configures
```

## 2. Tables

### Identity

| Table | Key columns | Notes |
| --- | --- | --- |
| `users` | `id`, `name`, `email` uq, `phone` uq, `password_hash`, `avatar_url`, `about`, `status`, `email_verified_at`, `phone_verified_at`, `onboarded_at`, `last_seen_at`, `presence`, `deleted_at` | `status`: `active`/`disabled`/`deleted`. Partial unique indexes ignore soft-deleted rows. |
| `user_profiles` | `user_id` PK→users, `accent_color`, `locale`, `timezone`, `business_name`, `is_business` | Extension table keeps the hot `users` row narrow. |
| `devices` | `id`, `user_id`, `name`, `platform`, `os`, `browser`, `ip`, `trusted`, `first_seen_at`, `last_active_at`, `revoked_at` | User-visible "linked devices". |
| `sessions` | `id`, `user_id`, `device_id`, `token_hash` uq, `user_agent`, `ip`, `expires_at`, `revoked_at`, `last_used_at` | Token stored SHA-256 hashed; never retrievable in plaintext. |
| `verification_tokens` | `id`, `user_id`, `purpose`, `channel`, `target`, `code_hash`, `attempts`, `expires_at`, `consumed_at` | Purpose: `verify_email`, `verify_phone`, `reset_password`, `two_step`, `change_contact`. Max 5 attempts enforced in service. |
| `device_link_requests` | `id`, `code` uq, `user_id`, `status`, `expires_at`, `approved_by_device_id`, `consumed_at` | QR/pairing-code linking; single use, 2-minute TTL. |
| `passkeys` | `id`, `user_id`, `credential_id` uq, `public_key`, `counter`, `transports`, `last_used_at` | WebAuthn; feature hidden unless the browser supports it. |

### Contacts

| Table | Key columns | Notes |
| --- | --- | --- |
| `contacts` | `id`, `owner_id`, `contact_user_id`, `name`, `phone`, `email`, `is_favorite`, `notes` | `UNIQUE(owner_id, contact_user_id)` and `UNIQUE(owner_id, phone)`. |
| `blocked_users` | `id`, `user_id`, `blocked_user_id`, `reason` | `UNIQUE(user_id, blocked_user_id)`. Blocking is checked in message delivery, calls, status visibility. |
| `contact_invitations` | `id`, `inviter_id`, `invitee_email`, `invitee_phone`, `token` uq, `status`, `expires_at` | For inviting people who are not yet users. |

### Conversations & messaging

| Table | Key columns | Notes |
| --- | --- | --- |
| `conversations` | `id`, `type`, `title`, `description`, `avatar_url`, `created_by`, `direct_key` uq, `last_message_at`, `last_message_preview`, `disappearing_seconds`, `is_locked`, `deleted_at` | `type`: `direct`/`group`/`channel`/`community`. `direct_key` = sorted `userA:userB` prevents duplicate DMs (race-safe). |
| `conversation_participants` | `id`, `conversation_id`, `user_id`, `role`, `joined_at`, `left_at`, `last_read_at`, `last_delivered_at`, `is_pinned` | `UNIQUE(conversation_id, user_id)`; index `(user_id, left_at)`. |
| `conversation_settings` | `id`, `conversation_id`, `user_id`, `muted_until`, `notification_level`, `theme`, `wallpaper`, `font_scale` | Per-user; `UNIQUE(conversation_id, user_id)`. |
| `conversation_archives` | `id`, `conversation_id`, `user_id`, `archived_at` | Per-user, `UNIQUE` pair. |
| `conversation_favorites` | `id`, `conversation_id`, `user_id` | Per-user, `UNIQUE` pair. |
| `custom_lists` / `custom_list_items` | `id`, `user_id`, `name`, `color`, `position` / `list_id`, `conversation_id` | Powers `/app/chats/custom`. |
| `messages` | `id`, `conversation_id`, `sender_id`, `type`, `content`, `metadata` jsonb, `reply_to_id`, `forwarded_from_id`, `thread_root_id`, `is_pinned`, `edited_at`, `deleted_at`, `deleted_for_all`, `client_nonce`, `created_at` | Index `(conversation_id, created_at DESC, id DESC)` for cursor pagination; `UNIQUE(sender_id, client_nonce)` for idempotent sends. |
| `message_attachments` | `id`, `message_id`, `media_id`, `kind`, `position` | Many media per message. |
| `message_reactions` | `id`, `message_id`, `user_id`, `emoji` | `UNIQUE(message_id, user_id, emoji)`; idempotent toggles. |
| `message_receipts` | `id`, `message_id`, `user_id`, `delivered_at`, `read_at` | `UNIQUE(message_id, user_id)`. Read receipts respect privacy setting. |
| `message_edits` | `id`, `message_id`, `previous_content`, `edited_by` | Audit trail for edits. |
| `message_pins` | `id`, `conversation_id`, `message_id`, `pinned_by` | `UNIQUE(conversation_id, message_id)`. |
| `starred_messages` | `id`, `user_id`, `message_id` | `UNIQUE(user_id, message_id)`. |
| `scheduled_messages` | `id`, `conversation_id`, `sender_id`, `content`, `type`, `metadata`, `scheduled_for`, `status`, `sent_message_id` | Worker dispatches due rows (`status='scheduled'` + index on `scheduled_for`). |
| `message_search_index` | `message_id` PK, `tsv` tsvector (generated) | GIN index; populated by trigger on `messages` insert/update. |

### Groups, status, channels, communities

| Table | Key columns | Notes |
| --- | --- | --- |
| `groups` | `id`, `conversation_id` uq, `name`, `description`, `avatar_url`, `owner_id`, `invite_code` uq, `permissions` jsonb | Group *is* a conversation; `groups` adds group-only metadata. |
| `group_members` | `id`, `group_id`, `user_id`, `role`, `joined_at` | Role `owner`/`admin`/`member`, `UNIQUE(group_id, user_id)`. |
| `group_roles` | `id`, `group_id`, `name`, `permissions` jsonb | Custom roles. |
| `group_permissions` | `id`, `group_id`, `key`, `value` | Normalised policy rows exposed by `/permissions`. |
| `group_invitations` | `id`, `group_id`, `inviter_id`, `invitee_id`, `token`, `status`, `expires_at` | Drives `/app/groups/invitations`. |
| `statuses` | `id`, `user_id`, `type`, `content`, `background`, `media_id`, `caption`, `privacy`, `audience` jsonb, `expires_at`, `deleted_at` | 24 h TTL; `expires_at` indexed for the cleanup worker. |
| `status_viewers` | `id`, `status_id`, `viewer_id`, `viewed_at` | `UNIQUE(status_id, viewer_id)`. |
| `status_reactions` | `id`, `status_id`, `user_id`, `emoji` | `UNIQUE(status_id, user_id)`; latest reaction wins. |
| `channels` | `id`, `owner_id`, `name`, `handle` uq, `description`, `avatar_url`, `category`, `is_verified` | Handle lower-cased, `^[a-z0-9_]{3,30}$`. |
| `channel_followers` | `id`, `channel_id`, `user_id`, `muted`, `last_read_at` | `UNIQUE(channel_id, user_id)` → unread counts and analytics. |
| `channel_updates` | `id`, `channel_id`, `author_id`, `type`, `content`, `media_id`, `deleted_at` | Type includes `poll`. |
| `channel_reactions` | `id`, `update_id`, `user_id`, `emoji` | `UNIQUE(update_id, user_id, emoji)`. |
| `channel_polls` / `channel_poll_votes` | `id`, `update_id` uq, `question`, `options` jsonb, `closes_at` / `poll_id`, `user_id`, `option_index` | Vote upsert per user. |
| `communities` | `id`, `name`, `description`, `avatar_url`, `owner_id`, `is_public`, `invite_code` uq | |
| `community_members` | `id`, `community_id`, `user_id`, `role` | |
| `community_groups` | `id`, `community_id`, `group_id`, `added_by` | `UNIQUE(community_id, group_id)`. |
| `community_announcements` | `id`, `community_id`, `author_id`, `content`, `media_id` | |
| `community_events` / `community_event_rsvps` | `id`, `community_id`, `title`, `starts_at`, `ends_at`, `location`, `created_by` / `event_id`, `user_id`, `response` | |
| `community_polls` / `community_poll_votes` | as channel polls, scoped to community | |

### Calls

| Table | Key columns | Notes |
| --- | --- | --- |
| `calls` | `id`, `conversation_id`, `initiator_id`, `type`, `status`, `topology`, `started_at`, `answered_at`, `ended_at`, `ended_by`, `duration_seconds` | `status`: `ringing`/`active`/`ended`/`missed`/`rejected`/`failed`. `topology`: `p2p`/`mesh`/`sfu`. |
| `call_participants` | `id`, `call_id`, `user_id`, `state`, `joined_at`, `left_at`, `is_muted`, `is_video` | `UNIQUE(call_id, user_id)`. |
| `call_links` | `id`, `code` uq, `creator_id`, `title`, `join_policy`, `expires_at`, `max_participants` | Reusable rooms (`/app/calls/links`). |
| `call_events` | `id`, `call_id`, `user_id`, `type`, `payload` jsonb | Timeline for `/calls/[callId]/history`. |

### Notifications, settings, media, misc

| Table | Key columns | Notes |
| --- | --- | --- |
| `notifications` | `id`, `user_id`, `type`, `title`, `body`, `data` jsonb, `read_at` | Index `(user_id, read_at, created_at DESC)`. |
| `notification_preferences` | `id`, `user_id`, `scope`, `settings` jsonb | `UNIQUE(user_id, scope)`. |
| `privacy_settings` | `user_id` PK, `last_seen`, `online`, `profile_photo`, `about`, `status`, `read_receipts`, `groups`, `calls`, `disappearing_default` | Audiences: `everyone`/`contacts`/`nobody` (`contacts_except` for groups). |
| `security_settings` | `user_id` PK, `two_step_enabled`, `two_step_pin_hash`, `recovery_email`, `updated_at` | |
| `user_preferences` | `user_id` PK, `theme`, `accent`, `density`, `locale`, `font_scale`, `reduced_motion`, `send_on_enter`, `media_autodownload` jsonb, `notification_sounds` jsonb | |
| `theme_preferences` | `id`, `user_id`, `scope`, `conversation_id`, `mode`, `wallpaper`, `bubble_color` | Per-chat theme override. |
| `media_files` | `id`, `owner_id`, `storage_key` uq, `provider`, `bucket`, `original_name`, `mime_type`, `size_bytes`, `checksum`, `width`, `height`, `duration_seconds`, `thumbnail_key`, `blurhash`, `kind`, `processing_state`, `deleted_at` | No binaries in the database. |
| `media_access` | `id`, `media_id`, `user_id`, `action`, `ip`, `created_at` | Download/view audit. |
| `media_processing_jobs` | `id`, `media_id`, `job_type`, `status`, `attempts`, `last_error`, `run_at` | Thumbnails, posters, BLUR hash. |
| `reports` | `id`, `reporter_id`, `target_type`, `target_id`, `reason`, `details`, `status` | |
| `audit_logs` | `id`, `user_id`, `action`, `target_type`, `target_id`, `ip`, `user_agent`, `metadata` jsonb | Login, device revoke, password change, privacy change. |
| `ai_conversations` / `ai_messages` | `id`, `user_id`, `title` / `id`, `conversation_id`, `role`, `content` | Provider-agnostic; no key ⇒ feature reports "not configured". |
| `business_profiles` | `id`, `user_id` uq, `name`, `category`, `description`, `address`, `website`, `email`, `phone`, `hours` jsonb | |
| `catalog_products` | `id`, `owner_id`, `name`, `description`, `price_cents`, `currency`, `category`, `image_media_id`, `is_available` | |
| `jobs` | `id`, `type`, `payload` jsonb, `status`, `run_at`, `attempts`, `locked_at`, `done_at` | `FOR UPDATE SKIP LOCKED` worker (scheduled messages, status expiry, media processing). |

## 3. Key indexes

```
messages            (conversation_id, created_at DESC, id DESC)
messages            (thread_root_id) WHERE thread_root_id IS NOT NULL
messages            GIN (tsv)
conversation_participants (user_id) WHERE left_at IS NULL
conversation_participants (conversation_id, user_id) UNIQUE
notifications       (user_id, read_at, created_at DESC)
statuses            (user_id, expires_at) / (expires_at) WHERE deleted_at IS NULL
channel_updates     (channel_id, created_at DESC)
channel_followers   (user_id)
media_files         (owner_id, created_at DESC)
sessions            (token_hash) UNIQUE / (user_id) WHERE revoked_at IS NULL
audit_logs          (user_id, created_at DESC)
jobs                (status, run_at) WHERE status = 'pending'
```

## 4. Transactions & invariants

* **Send message**: `BEGIN` → membership check (`conversation_participants … FOR SHARE`) → insert message →
  insert attachments/receipts → update `conversations.last_message_at` → `COMMIT` → emit socket events.
  Duplicate `client_nonce` returns the existing message instead of a second row.
* **Create direct conversation**: insert with `direct_key`; on unique violation, select the existing row.
* **Create group**: conversation + participant rows + group + owner membership in one transaction.
* **Remove participant**: soft `left_at`, delete their conversation settings rows; messages are retained
  (deleting a user's history for everyone would be destructive and is not claimed as a feature).
* **Delete account**: soft-delete user, revoke sessions, anonymise display fields, retain messages with
  `sender_id` intact (documented in `docs/security.md`).
* **Read receipts**: server-side clamp (`read_at = GREATEST(existing, now)`), so cursor-based reads cannot
  regress.

## 5. Seed data

`lib/db/seed.ts` creates a deterministic demo world (fictional people, groups, channels, communities,
statuses, calls, media rows, AI history) behind `npm run db:seed`. Accounts:

| Account | Password | Role in demo |
| --- | --- | --- |
| `amina@oryxchat.dev` | `OryxDemo!234` | primary demo user (many chats) |
| `kwame@oryxchat.dev` | `OryxDemo!234` | contact, group admin |
| `leila@oryxchat.dev` | `OryxDemo!234` | contact, channel owner |
| `tomas@oryxchat.dev` | `OryxDemo!234` | contact, community owner |

Seed is idempotent (delete-by-email then re-insert) and refuses to run when `NODE_ENV=production` unless
`ALLOW_PROD_SEED=true`.
