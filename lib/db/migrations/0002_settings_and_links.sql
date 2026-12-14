-- Additive follow-ups discovered while wiring the UI layer.

-- Channels can be joined by code as well as by discovery.
alter table channels add column if not exists invite_code text unique;

-- Devices track last contact separately from creation.
alter table devices add column if not exists last_seen_at timestamptz not null default now();

-- Starred message queries scope by conversation without a join.
alter table starred_messages add column if not exists conversation_id uuid references conversations(id) on delete cascade;
create index if not exists starred_messages_conversation_idx on starred_messages (conversation_id);

-- Starred rows created before this migration can be backfilled from their message.
update starred_messages sm
   set conversation_id = m.conversation_id
  from messages m
 where m.id = sm.message_id and sm.conversation_id is null;

-- Group calls and scheduled messages are polled by workers.
create index if not exists scheduled_messages_due_idx on scheduled_messages (scheduled_for) where status = 'scheduled';
create index if not exists calls_started_idx on calls (started_at desc);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);

-- Feature flags let the docs track what is actually switched on per deployment.
create table if not exists feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text,
  updated_at timestamptz not null default now()
);
