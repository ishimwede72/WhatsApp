import { many, query } from '@/lib/db'

export type SearchResults = {
  messages: { id: string; conversationId: string; conversationTitle: string; content: string; createdAt: string; senderName: string | null }[]
  contacts: { id: string; name: string; about: string | null; avatarUrl: string | null }[]
  groups: { id: string; name: string; conversationId: string; memberCount: number }[]
  channels: { id: string; name: string; handle: string; followerCount: number }[]
  communities: { id: string; name: string; memberCount: number }[]
  media: { id: string; name: string; kind: string; url: string }[]
}

const like = (q: string) => `%${q.replace(/[%_\\]/g, '')}%`

export async function searchAll(userId: string, q: string): Promise<SearchResults> {
  if (!q.trim()) {
    return { messages: [], contacts: [], groups: [], channels: [], communities: [], media: [] }
  }
  const term = like(q)
  const [messages, contacts, groups, channels, communities, media] = await Promise.all([
    many<{ id: string; conversation_id: string; title: string | null; other_name: string | null; content: string; created_at: Date; sender_name: string | null; type: string }>(
      `select m.id, m.conversation_id, c.title, c.type, m.content, m.created_at, u.name as sender_name,
              (select u2.name from conversation_participants p join users u2 on u2.id = p.user_id
                where p.conversation_id = c.id and p.user_id <> $1 limit 1) as other_name
       from messages m
       join conversations c on c.id = m.conversation_id
       join conversation_participants cp on cp.conversation_id = c.id and cp.user_id = $1 and cp.left_at is null
       left join users u on u.id = m.sender_id
       where m.deleted_at is null and m.content ilike $2
       order by m.created_at desc limit 8`,
      [userId, term],
    ),
    many<{ id: string; name: string; about: string | null; avatar_key: string | null }>(
      `select u.id, u.name, u.about, mf.storage_key as avatar_key
       from users u left join media_files mf on mf.id = u.avatar_media_id
       where u.deleted_at is null and u.id <> $1
         and (u.name ilike $2 or u.email ilike $2)
         and not exists(select 1 from blocked_users b where b.user_id = $1 and b.blocked_user_id = u.id)
       order by (exists(select 1 from contacts c where c.owner_id = $1 and c.contact_user_id = u.id)) desc, u.name
       limit 8`,
      [userId, term],
    ),
    many<{ id: string; name: string; conversation_id: string; member_count: string }>(
      `select g.id, g.name, g.conversation_id,
              (select count(*) from group_members gm2 where gm2.group_id = g.id) as member_count
       from groups g join conversation_participants cp on cp.conversation_id = g.conversation_id and cp.user_id = $1
       where g.name ilike $2 order by g.name limit 8`,
      [userId, term],
    ),
    many<{ id: string; name: string; handle: string; follower_count: string }>(
      `select ch.id, ch.name, ch.handle,
              (select count(*) from channel_followers cf where cf.channel_id = ch.id) as follower_count
       from channels ch where ch.name ilike $1 or ch.handle ilike $1 order by follower_count desc limit 8`,
      [term],
    ).catch(() => []),
    many<{ id: string; name: string; member_count: string }>(
      `select cm.id, cm.name, (select count(*) from community_members m where m.community_id = cm.id) as member_count
       from communities cm where cm.is_public and cm.name ilike $1 limit 8`,
      [term],
    ),
    many<{ id: string; original_name: string; kind: string; storage_key: string }>(
      `select mf.id, mf.original_name, mf.kind, mf.storage_key from media_files mf
       where mf.owner_id = $1 and mf.deleted_at is null and mf.original_name ilike $2
       order by mf.created_at desc limit 8`,
      [userId, term],
    ),
  ])
  return {
    messages: messages.map((m) => ({
      id: m.id,
      conversationId: m.conversation_id,
      conversationTitle: m.type === 'direct' ? m.other_name ?? 'Direct chat' : m.title ?? 'Group',
      content: m.content,
      createdAt: m.created_at.toISOString(),
      senderName: m.sender_name,
    })),
    contacts: contacts.map((c) => ({
      id: c.id,
      name: c.name,
      about: c.about,
      avatarUrl: c.avatar_key ? `/api/media/by-key/${c.avatar_key}` : null,
    })),
    groups: groups.map((g) => ({ id: g.id, name: g.name, conversationId: g.conversation_id, memberCount: Number(g.member_count) })),
    channels: channels.map((c) => ({ id: c.id, name: c.name, handle: c.handle, followerCount: Number(c.follower_count) })),
    communities: communities.map((c) => ({ id: c.id, name: c.name, memberCount: Number(c.member_count) })),
    media: media.map((m) => ({ id: m.id, name: m.original_name, kind: m.kind, url: `/api/media/${m.id}/download` })),
  }
}

export async function searchGroups(userId: string, q: string) {
  return many(
    `select g.id, g.name, g.conversation_id, (select count(*) from group_members gm where gm.group_id = g.id) as member_count
     from groups g join conversation_participants cp on cp.conversation_id = g.conversation_id and cp.user_id = $1
     where g.name ilike $2 or g.description ilike $2`,
    [userId, like(q)],
  )
}

export async function searchContacts(userId: string, q: string) {
  return many(
    `select u.id, u.name, u.about, mf.storage_key as avatar_key
     from users u left join media_files mf on mf.id = u.avatar_media_id
     where u.deleted_at is null and u.id <> $1 and (u.name ilike $2 or u.email ilike $2 or u.phone like $2)
     order by u.name limit 25`,
    [userId, like(q)],
  )
}

export async function sharedMedia(conversationId: string, userId: string, kind?: string) {
  const rows = await many<{
    id: string
    kind: string
    original_name: string
    storage_key: string
    size_bytes: string
    created_at: Date
    mime_type: string
    message_id: string
  }>(
    `select mf.id, mf.kind, mf.original_name, mf.storage_key, mf.size_bytes, mf.created_at, mf.mime_type, ma.message_id
     from message_attachments ma
     join media_files mf on mf.id = ma.media_id
     join messages m on m.id = ma.message_id
     join conversation_participants cp on cp.conversation_id = m.conversation_id and cp.user_id = $2
     where m.conversation_id = $1 and m.deleted_at is null and mf.deleted_at is null
       ${kind ? 'and mf.kind = $3' : ''}
     order by m.created_at desc limit 200`,
    kind ? [conversationId, userId, kind] : [conversationId, userId],
  )
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.original_name,
    mimeType: r.mime_type,
    size: Number(r.size_bytes),
    createdAt: r.created_at.toISOString(),
    url: `/api/media/${r.id}/download`,
    previewUrl: `/api/media/by-key/${r.storage_key}`,
    messageId: r.message_id,
  }))
}

export async function sharedLinks(conversationId: string, userId: string) {
  const rows = await many<{ id: string; content: string; created_at: Date; sender_name: string | null }>(
    `select m.id, m.content, m.created_at, u.name as sender_name
     from messages m
     join conversation_participants cp on cp.conversation_id = m.conversation_id and cp.user_id = $2
     left join users u on u.id = m.sender_id
     where m.conversation_id = $1 and m.deleted_at is null and m.content ~* 'https?://'
     order by m.created_at desc limit 100`,
    [conversationId, userId],
  )
  return rows.flatMap((r) => {
    const matches = r.content.match(/https?:\/\/[^\s]+/g) ?? []
    return matches.map((url, i) => ({
      id: `${r.id}-${i}`,
      url,
      messageId: r.id,
      senderName: r.sender_name,
      createdAt: r.created_at.toISOString(),
    }))
  })
}

export async function pinnedMessages(conversationId: string, userId: string) {
  return many<{ id: string; content: string | null; created_at: Date; name: string | null }>(
    `select m.id, m.content, m.created_at, u.name from message_pins mp
     join messages m on m.id = mp.message_id
     join conversation_participants cp on cp.conversation_id = mp.conversation_id and cp.user_id = $2
     left join users u on u.id = m.sender_id
     where mp.conversation_id = $1 and m.deleted_at is null order by m.created_at desc`,
    [conversationId, userId],
  )
}

export async function starredMessages(userId: string, conversationId?: string) {
  const rows = await many<{ id: string; content: string | null; created_at: Date; conversation_id: string; title: string | null; other_name: string | null; type: string }>(
    `select m.id, m.content, m.created_at, m.conversation_id, c.title, c.type,
            (select u2.name from conversation_participants p join users u2 on u2.id = p.user_id
              where p.conversation_id = c.id and p.user_id <> $1 limit 1) as other_name
     from starred_messages sm
     join messages m on m.id = sm.message_id
     join conversations c on c.id = m.conversation_id
     where sm.user_id = $1 and m.deleted_at is null ${conversationId ? 'and m.conversation_id = $2' : ''}
     order by m.created_at desc limit 200`,
    conversationId ? [userId, conversationId] : [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    content: r.content,
    createdAt: r.created_at.toISOString(),
    conversationId: r.conversation_id,
    conversationTitle: r.type === 'direct' ? r.other_name ?? 'Direct chat' : r.title ?? 'Group',
  }))
}

export async function scheduledMessages(userId: string) {
  const rows = await many<{ id: string; conversation_id: string; content: string; scheduled_for: Date; status: string; title: string | null; type: string; other_name: string | null }>(
    `select s.id, s.conversation_id, s.content, s.scheduled_for, s.status, c.title, c.type,
            (select u.name from conversation_participants p join users u on u.id = p.user_id
              where p.conversation_id = c.id and p.user_id <> $1 limit 1) as other_name
     from scheduled_messages s join conversations c on c.id = s.conversation_id
     where s.sender_id = $1 order by s.scheduled_for asc`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    conversationTitle: r.type === 'direct' ? r.other_name ?? 'Direct chat' : r.title ?? 'Group',
    content: r.content,
    scheduledFor: r.scheduled_for.toISOString(),
    status: r.status,
  }))
}

export async function listUserMediaLibrary(userId: string) {
  const rows = await many<{ id: string; kind: string; original_name: string; storage_key: string; size_bytes: string; created_at: Date }>(
    `select id, kind, original_name, storage_key, size_bytes, created_at from media_files
     where owner_id = $1 and deleted_at is null order by created_at desc limit 200`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.original_name,
    size: Number(r.size_bytes),
    createdAt: r.created_at.toISOString(),
    previewUrl: `/api/media/by-key/${r.storage_key}`,
    url: `/api/media/${r.id}/download`,
  }))
}

void query
