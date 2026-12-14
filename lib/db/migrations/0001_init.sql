-- ===========================================================================
-- 0001_init.sql — Oryx Chat / WhatsApp workspace schema
-- Plain PostgreSQL 15+. Applies unchanged to Supabase, RDS, or local Postgres.
-- ===========================================================================
-- gen_random_uuid() is built into PostgreSQL 13+, so pgcrypto is only needed on older
-- servers. Enable it best-effort so this file applies unchanged everywhere.
do $$ begin
  create extension if not exists "pgcrypto";
exception when others then
  raise notice 'pgcrypto unavailable (fine on PostgreSQL 13+): %', sqlerrm;
end $$;

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- --------------------------------------------------------------------- identity
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  password_hash text not null,
  about text default 'Available',
  avatar_media_id uuid,
  status text not null default 'active' check (status in ('active','disabled','deleted')),
  presence text not null default 'offline' check (presence in ('online','away','offline')),
  last_seen_at timestamptz,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index users_email_key on users (lower(email)) where email is not null and deleted_at is null;
create unique index users_phone_key on users (phone) where phone is not null and deleted_at is null;
create index users_name_idx on users (lower(name));

create table user_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  accent_color text default '#0E7A5F',
  locale text default 'en',
  timezone text default 'UTC',
  is_business boolean not null default false,
  business_name text,
  updated_at timestamptz not null default now()
);

create table devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  platform text not null default 'web',
  os text,
  browser text,
  ip text,
  trusted boolean not null default false,
  first_seen_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index devices_user_idx on devices (user_id) where revoked_at is null;

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  device_id uuid references devices(id) on delete cascade,
  token_hash text not null unique,
  user_agent text,
  ip text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions (user_id) where revoked_at is null;

create table verification_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  purpose text not null check (purpose in ('verify_email','verify_phone','reset_password','two_step','change_contact')),
  channel text not null check (channel in ('email','phone')),
  target text,
  code_hash text,
  payload jsonb not null default '{}'::jsonb,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index verification_tokens_user_idx on verification_tokens (user_id, purpose);

create table device_link_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid references users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','consumed','expired')),
  platform text default 'web',
  expires_at timestamptz not null,
  approved_by_device_id uuid references devices(id) on delete set null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------------- contacts
create table contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  contact_user_id uuid not null references users(id) on delete cascade,
  name text not null,
  is_favorite boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, contact_user_id)
);
create index contacts_owner_idx on contacts (owner_id);
create index contacts_favorite_idx on contacts (owner_id) where is_favorite;

create table blocked_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  blocked_user_id uuid not null references users(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (user_id, blocked_user_id)
);

create table contact_invitations (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references users(id) on delete cascade,
  invitee_email text,
  invitee_phone text,
  token text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------- conversations
create table conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('direct','group')),
  title text,
  description text,
  avatar_url text,
  avatar_media_id uuid,
  created_by uuid references users(id) on delete set null,
  direct_key text unique,
  last_message_at timestamptz,
  last_message_preview text,
  disappearing_seconds integer,
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index conversations_recent_idx on conversations (last_message_at desc nulls last);

create table conversation_participants (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  last_read_at timestamptz,
  last_delivered_at timestamptz,
  is_pinned boolean not null default false,
  unique (conversation_id, user_id)
);
create index participants_user_idx on conversation_participants (user_id) where left_at is null;
create index participants_conv_idx on conversation_participants (conversation_id) where left_at is null;

create table conversation_settings (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  muted_until timestamptz,
  notification_level text not null default 'all' check (notification_level in ('all','mentions','none')),
  theme text,
  wallpaper text,
  font_scale numeric,
  updated_at timestamptz not null default now(),
  unique (conversation_id, user_id)
);

create table conversation_archives (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  archived_at timestamptz not null default now(),
  unique (conversation_id, user_id)
);

create table conversation_favorites (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  unique (conversation_id, user_id)
);

create table custom_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  color text default '#0E7A5F',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table custom_list_items (
  list_id uuid not null references custom_lists(id) on delete cascade,
  conversation_id uuid not null references conversations(id) on delete cascade,
  primary key (list_id, conversation_id)
);

-- --------------------------------------------------------------------- messages
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid references users(id) on delete set null,
  type text not null default 'text' check (type in ('text','image','video','audio','voice','document','sticker','location','contact','system','poll')),
  content text,
  metadata jsonb not null default '{}'::jsonb,
  reply_to_id uuid references messages(id) on delete set null,
  forwarded_from_id uuid references messages(id) on delete set null,
  thread_root_id uuid references messages(id) on delete cascade,
  is_pinned boolean not null default false,
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_for_all boolean not null default false,
  client_nonce text,
  created_at timestamptz not null default now()
);
create index messages_conv_idx on messages (conversation_id, created_at desc, id desc);
create index messages_thread_idx on messages (thread_root_id) where thread_root_id is not null;
create unique index messages_nonce_key on messages (sender_id, client_nonce) where client_nonce is not null;
create index messages_search_idx on messages using gin (to_tsvector('simple', coalesce(content,'')));

create table message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);

create table message_receipts (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  delivered_at timestamptz,
  read_at timestamptz,
  unique (message_id, user_id)
);
create index receipts_message_idx on message_receipts (message_id);

create table message_edits (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  previous_content text,
  edited_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table message_pins (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  message_id uuid not null references messages(id) on delete cascade,
  pinned_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (conversation_id, message_id)
);

create table starred_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  message_id uuid not null references messages(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, message_id)
);

create table scheduled_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references users(id) on delete cascade,
  content text not null,
  type text not null default 'text',
  scheduled_for timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','sent','cancelled','failed')),
  sent_message_id uuid references messages(id) on delete set null,
  created_at timestamptz not null default now()
);
create index scheduled_due_idx on scheduled_messages (scheduled_for) where status = 'scheduled';

-- ----------------------------------------------------------------------- groups
create table groups (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null unique references conversations(id) on delete cascade,
  name text not null,
  description text,
  avatar_url text,
  avatar_media_id uuid,
  owner_id uuid not null references users(id) on delete cascade,
  invite_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);
create index group_members_user_idx on group_members (user_id);

create table group_roles (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  name text not null,
  permissions jsonb not null default '{}'::jsonb,
  unique (group_id, name)
);

create table group_permissions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  key text not null,
  value text not null,
  unique (group_id, key)
);

create table group_invitations (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  inviter_id uuid not null references users(id) on delete cascade,
  invitee_id uuid not null references users(id) on delete cascade,
  token text unique,
  status text not null default 'pending' check (status in ('pending','accepted','declined','revoked')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (group_id, invitee_id, status)
);

-- ----------------------------------------------------------------------- status
create table statuses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null default 'text' check (type in ('text','image','video')),
  content text,
  background text default '#0E7A5F',
  media_id uuid,
  caption text,
  privacy text not null default 'contacts' check (privacy in ('contacts','contacts_except','selected','everyone')),
  audience jsonb not null default '[]'::jsonb,
  expires_at timestamptz not null default now() + interval '24 hours',
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index statuses_user_idx on statuses (user_id, created_at desc);
create index statuses_expiry_idx on statuses (expires_at) where deleted_at is null;

create table status_viewers (
  id uuid primary key default gen_random_uuid(),
  status_id uuid not null references statuses(id) on delete cascade,
  viewer_id uuid not null references users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  unique (status_id, viewer_id)
);

create table status_reactions (
  id uuid primary key default gen_random_uuid(),
  status_id uuid not null references statuses(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (status_id, user_id)
);

-- --------------------------------------------------------------------- channels
create table channels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  name text not null,
  handle text not null unique,
  description text,
  avatar_url text,
  avatar_media_id uuid,
  category text not null default 'general',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index channels_category_idx on channels (category);

create table channel_followers (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references channels(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  muted boolean not null default false,
  last_read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (channel_id, user_id)
);
create index channel_followers_user_idx on channel_followers (user_id);

create table channel_updates (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references channels(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  type text not null default 'text' check (type in ('text','image','video','poll','document')),
  content text,
  media_id uuid,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index channel_updates_idx on channel_updates (channel_id, created_at desc);

create table channel_reactions (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null references channel_updates(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  emoji text not null,
  unique (update_id, user_id, emoji)
);

create table channel_polls (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null unique references channel_updates(id) on delete cascade,
  question text not null,
  options jsonb not null,
  closes_at timestamptz
);

create table channel_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references channel_polls(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  option_index integer not null,
  unique (poll_id, user_id)
);

-- ------------------------------------------------------------------ communities
create table communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  avatar_url text,
  avatar_media_id uuid,
  owner_id uuid not null references users(id) on delete cascade,
  is_public boolean not null default true,
  invite_code text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table community_members (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  unique (community_id, user_id)
);
create index community_members_user_idx on community_members (user_id);

create table community_groups (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities(id) on delete cascade,
  group_id uuid not null references groups(id) on delete cascade,
  added_by uuid references users(id) on delete set null,
  unique (community_id, group_id)
);

create table community_announcements (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  content text not null,
  media_id uuid,
  created_at timestamptz not null default now()
);
create index community_ann_idx on community_announcements (community_id, created_at desc);

create table community_events (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities(id) on delete cascade,
  created_by uuid references users(id) on delete set null,
  title text not null,
  description text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table community_event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references community_events(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  response text not null check (response in ('going','maybe','declined')),
  unique (event_id, user_id)
);

create table community_polls (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities(id) on delete cascade,
  question text not null,
  options jsonb not null,
  closes_at timestamptz,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table community_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references community_polls(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  option_index integer not null,
  unique (poll_id, user_id)
);

-- ------------------------------------------------------------------------ calls
create table calls (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete set null,
  initiator_id uuid not null references users(id) on delete cascade,
  type text not null check (type in ('voice','video')),
  status text not null default 'ringing' check (status in ('ringing','active','ended','missed','rejected','failed')),
  topology text not null default 'p2p' check (topology in ('p2p','mesh','sfu')),
  call_link_id uuid,
  started_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  ended_by uuid references users(id) on delete set null,
  duration_seconds integer
);
create index calls_initiator_idx on calls (initiator_id, started_at desc);

create table call_participants (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references calls(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  state text not null default 'invited' check (state in ('invited','joined','left','rejected','missed')),
  joined_at timestamptz,
  left_at timestamptz,
  is_muted boolean not null default false,
  is_video boolean not null default true,
  unique (call_id, user_id)
);

create table call_links (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  creator_id uuid not null references users(id) on delete cascade,
  title text,
  join_policy text not null default 'approval' check (join_policy in ('open','approval')),
  expires_at timestamptz,
  max_participants integer default 4,
  created_at timestamptz not null default now()
);

create table call_events (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references calls(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------- notifications & settings
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, read_at, created_at desc);

create table notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  scope text not null default 'default',
  settings jsonb not null default '{}'::jsonb,
  unique (user_id, scope)
);

create table privacy_settings (
  user_id uuid primary key references users(id) on delete cascade,
  last_seen text not null default 'everyone' check (last_seen in ('everyone','contacts','nobody')),
  online text not null default 'everyone' check (online in ('everyone','contacts','nobody')),
  profile_photo text not null default 'everyone' check (profile_photo in ('everyone','contacts','nobody')),
  about text not null default 'everyone' check (about in ('everyone','contacts','nobody')),
  status text not null default 'contacts' check (status in ('everyone','contacts','contacts_except','selected')),
  read_receipts boolean not null default true,
  groups text not null default 'everyone' check (groups in ('everyone','contacts','nobody')),
  calls text not null default 'contacts' check (calls in ('everyone','contacts','nobody')),
  disappearing_default integer,
  updated_at timestamptz not null default now()
);

create table security_settings (
  user_id uuid primary key references users(id) on delete cascade,
  two_step_enabled boolean not null default false,
  two_step_pin_hash text,
  recovery_email text,
  updated_at timestamptz not null default now()
);

create table user_preferences (
  user_id uuid primary key references users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light','dark','system')),
  accent text default '#0E7A5F',
  density text not null default 'comfortable' check (density in ('comfortable','compact')),
  locale text not null default 'en',
  font_scale numeric not null default 1,
  reduced_motion boolean not null default false,
  send_on_enter boolean not null default true,
  media_autodownload jsonb not null default '{"photos":true,"videos":false,"documents":false}'::jsonb,
  notification_sounds jsonb not null default '{"message":true,"call":true}'::jsonb,
  updated_at timestamptz not null default now()
);

create table theme_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  scope text not null default 'global' check (scope in ('global','conversation')),
  conversation_id uuid references conversations(id) on delete cascade,
  mode text not null default 'system' check (mode in ('light','dark','system')),
  wallpaper text,
  bubble_color text
);

-- ------------------------------------------------------------------------ media
create table media_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  storage_key text not null unique,
  provider text not null default 'local',
  bucket text,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  checksum text,
  width integer,
  height integer,
  duration_seconds numeric,
  thumbnail_key text,
  kind text not null check (kind in ('image','video','audio','voice','document')),
  processing_state text not null default 'ready' check (processing_state in ('pending','ready','failed')),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index media_owner_idx on media_files (owner_id, created_at desc);
create index media_kind_idx on media_files (kind);

create table media_access (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references media_files(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  action text not null check (action in ('view','download')),
  ip text,
  created_at timestamptz not null default now()
);

create table media_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references media_files(id) on delete cascade,
  job_type text not null,
  status text not null default 'pending' check (status in ('pending','running','done','failed')),
  attempts integer not null default 0,
  last_error text,
  run_at timestamptz not null default now()
);

create table message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages(id) on delete cascade,
  media_id uuid not null references media_files(id) on delete cascade,
  kind text not null,
  position integer not null default 0
);
create index attachments_message_idx on message_attachments (message_id);
create index attachments_media_idx on message_attachments (media_id);

alter table users add constraint users_avatar_media_fk foreign key (avatar_media_id) references media_files(id) on delete set null;
alter table conversations add constraint conversations_avatar_media_fk foreign key (avatar_media_id) references media_files(id) on delete set null;
alter table groups add constraint groups_avatar_media_fk foreign key (avatar_media_id) references media_files(id) on delete set null;
alter table channels add constraint channels_avatar_media_fk foreign key (avatar_media_id) references media_files(id) on delete set null;
alter table communities add constraint communities_avatar_media_fk foreign key (avatar_media_id) references media_files(id) on delete set null;
alter table call_links add constraint call_links_creator_fk2 foreign key (creator_id) references users(id) on delete cascade;
alter table statuses add constraint statuses_media_fk foreign key (media_id) references media_files(id) on delete set null;
alter table channel_updates add constraint channel_updates_media_fk foreign key (media_id) references media_files(id) on delete set null;

-- ------------------------------------------------------------------- business/AI
create table business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  name text not null,
  category text,
  description text,
  address text,
  website text,
  email text,
  phone text,
  hours jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table catalog_categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  unique (owner_id, name)
);

create table catalog_products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references users(id) on delete cascade,
  category_id uuid references catalog_categories(id) on delete set null,
  name text not null,
  description text,
  price_cents integer not null default 0,
  currency text not null default 'USD',
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index catalog_owner_idx on catalog_products (owner_id);

create table ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now()
);

create table ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- audit & reports
create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references users(id) on delete set null,
  target_type text not null,
  target_id uuid,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  ip text,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_user_idx on audit_logs (user_id, created_at desc);

create table app_jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','running','done','failed')),
  run_at timestamptz not null default now(),
  attempts integer not null default 0,
  last_error text,
  locked_at timestamptz,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index app_jobs_due_idx on app_jobs (status, run_at) where status = 'pending';

-- ------------------------------------------------------------- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['users','conversations','groups','channels','communities','catalog_products','business_profiles','user_profiles','privacy_settings','security_settings','user_preferences','conversation_settings','contacts']
  loop
    execute format('create trigger %I_updated before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
end $$;


