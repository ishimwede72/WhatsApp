import { many } from '@/lib/db'

const EXPECTED: Record<string, string[]> = {
  statuses: ['user_id', 'type', 'content', 'background', 'caption', 'media_id', 'privacy', 'audience', 'expires_at', 'deleted_at'],
  status_viewers: ['status_id', 'viewer_id', 'viewed_at'],
  status_reactions: ['status_id', 'user_id', 'emoji'],
  channels: ['owner_id', 'name', 'handle', 'description', 'category', 'is_verified', 'avatar_media_id', 'invite_code'],
  channel_followers: ['channel_id', 'user_id', 'muted', 'last_read_at'],
  channel_updates: ['channel_id', 'author_id', 'type', 'content', 'media_id', 'deleted_at'],
  channel_reactions: ['update_id', 'user_id', 'emoji'],
  channel_polls: ['update_id', 'question', 'options'],
  channel_poll_votes: ['poll_id', 'user_id', 'option_index'],
  calls: ['conversation_id', 'initiator_id', 'type', 'status', 'topology', 'started_at', 'answered_at', 'ended_at', 'duration_seconds', 'ended_by'],
  call_participants: ['call_id', 'user_id', 'state', 'is_muted', 'is_video', 'joined_at', 'left_at'],
  call_events: ['call_id', 'user_id', 'type', 'payload'],
  call_links: ['code', 'creator_id', 'title', 'join_policy', 'expires_at', 'max_participants'],
  communities: ['name', 'description', 'owner_id', 'is_public', 'invite_code', 'avatar_media_id'],
  community_members: ['community_id', 'user_id', 'role'],
  community_groups: ['community_id', 'group_id', 'added_by'],
  community_announcements: ['community_id', 'author_id', 'content'],
  community_events: ['community_id', 'created_by', 'title', 'starts_at', 'ends_at'],
  community_event_rsvps: ['event_id', 'user_id', 'response'],
  community_polls: ['community_id', 'question', 'options', 'created_by'],
  community_poll_votes: ['poll_id', 'user_id', 'option_index'],
  groups: ['conversation_id', 'name', 'description', 'owner_id', 'invite_code', 'avatar_media_id'],
  group_members: ['group_id', 'user_id', 'role'],
  group_permissions: ['group_id', 'key', 'value'],
  group_invitations: ['group_id', 'inviter_id', 'invitee_id', 'status'],
  contacts: ['owner_id', 'contact_user_id', 'name', 'is_favorite'],
  blocked_users: ['user_id', 'blocked_user_id'],
  privacy_settings: ['user_id', 'last_seen', 'online', 'profile_photo', 'about', 'status', 'read_receipts', 'groups', 'calls', 'disappearing_default'],
  user_preferences: ['user_id', 'theme', 'accent', 'density', 'locale', 'font_scale', 'reduced_motion', 'send_on_enter', 'media_autodownload', 'notification_sounds'],
  notification_preferences: ['user_id', 'scope', 'settings'],
  security_settings: ['user_id', 'two_step_enabled', 'recovery_email'],
  notifications: ['user_id', 'type', 'title', 'body', 'data', 'read_at'],
  audit_logs: ['user_id', 'action', 'ip', 'metadata'],
  devices: ['id', 'user_id', 'name', 'last_seen_at'],
  sessions: ['id', 'user_id', 'device_id', 'revoked_at', 'expires_at', 'ip', 'user_agent', 'last_used_at'],
  media_files: ['id', 'owner_id', 'storage_key', 'original_name', 'kind', 'mime_type', 'size_bytes', 'deleted_at'],
  message_attachments: ['message_id', 'media_id'],
  message_pins: ['conversation_id', 'message_id'],
  starred_messages: ['user_id', 'message_id', 'conversation_id'],
  scheduled_messages: ['sender_id', 'conversation_id', 'content', 'scheduled_for', 'status'],
  device_link_requests: ['code', 'status', 'expires_at', 'user_id', 'approved_by_device_id'],
  catalog_products: ['owner_id', 'name', 'description', 'price_cents', 'currency', 'category_id', 'is_available', 'image_url'],
  catalog_categories: ['owner_id', 'name', 'position'],
  business_profiles: ['user_id', 'name', 'category', 'description', 'address', 'website', 'email', 'phone'],
  ai_conversations: ['user_id', 'title'],
  ai_messages: ['conversation_id', 'role', 'content'],
  user_profiles: ['user_id', 'is_business', 'business_name'],
  reports: ['reporter_id', 'target_type', 'target_id', 'reason', 'details'],
  users: ['id', 'name', 'about', 'presence', 'last_seen_at', 'avatar_media_id', 'phone', 'email', 'deleted_at'],
}

async function main() {
  const rows = await many<{ table_name: string; column_name: string }>(
    `select table_name, column_name from information_schema.columns where table_schema = 'public'`,
  )
  const map = new Map<string, Set<string>>()
  for (const r of rows) {
    if (!map.has(r.table_name)) map.set(r.table_name, new Set())
    map.get(r.table_name)!.add(r.column_name)
  }
  let problems = 0
  for (const [table, cols] of Object.entries(EXPECTED)) {
    const have = map.get(table)
    if (!have) {
      console.log(`MISSING TABLE ${table}`)
      problems++
      continue
    }
    for (const col of cols) {
      if (!have.has(col)) {
        console.log(`MISSING COLUMN ${table}.${col}`)
        problems++
      }
    }
  }
  console.log(problems ? `${problems} schema problems` : 'schema matches service expectations')
  process.exit(problems ? 1 : 0)
}

void main()
