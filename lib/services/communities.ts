import { many, one, query, withTransaction } from '@/lib/db'
import { conflict, forbidden, notFound } from '@/lib/api/errors'

export type CommunitySummary = {
  id: string
  name: string
  description: string | null
  avatarUrl: string | null
  isPublic: boolean
  memberCount: number
  groupCount: number
  myRole: string | null
  isOwner: boolean
}

const SUMMARY = `
  select cm.id, cm.name, cm.description, cm.is_public, cm.owner_id, mf.storage_key as avatar_key,
         (select count(*) from community_members m where m.community_id = cm.id) as member_count,
         (select count(*) from community_groups g where g.community_id = cm.id) as group_count,
         (select role from community_members m where m.community_id = cm.id and m.user_id = $1) as my_role
  from communities cm left join media_files mf on mf.id = cm.avatar_media_id
`

type Row = {
  id: string
  name: string
  description: string | null
  is_public: boolean
  owner_id: string
  avatar_key: string | null
  member_count: string
  group_count: string
  my_role: string | null
}

function map(row: Row, userId: string): CommunitySummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    avatarUrl: row.avatar_key ? `/api/media/by-key/${row.avatar_key}` : null,
    isPublic: row.is_public,
    memberCount: Number(row.member_count),
    groupCount: Number(row.group_count),
    myRole: row.my_role,
    isOwner: row.owner_id === userId,
  }
}

export async function createCommunity(userId: string, input: { name: string; description?: string; isPublic: boolean }) {
  return withTransaction(async (client) => {
    const row = await client.query<{ id: string }>(
      `insert into communities (name, description, owner_id, is_public, invite_code)
       values ($1,$2,$3,$4, substr(md5(random()::text), 1, 10)) returning id`,
      [input.name, input.description ?? null, userId, input.isPublic],
    )
    const id = row.rows[0]!.id
    await client.query(`insert into community_members (community_id, user_id, role) values ($1,$2,'owner')`, [id, userId])
    // Every community gets an announcement feed backed by a group conversation.
    const conversation = await client.query<{ id: string }>(
      `insert into conversations (type, title, description, created_by) values ('group',$1,$2,$3) returning id`,
      [`${input.name} · Announcements`, input.description ?? null, userId],
    )
    const conversationId = conversation.rows[0]!.id
    await client.query(
      `insert into conversation_participants (conversation_id, user_id, role) values ($1,$2,'owner')`,
      [conversationId, userId],
    )
    const group = await client.query<{ id: string }>(
      `insert into groups (conversation_id, name, description, owner_id, invite_code)
       values ($1,$2,$3,$4, substr(md5(random()::text), 1, 10)) returning id`,
      [conversationId, `${input.name} · Announcements`, 'Community announcements only admins can post.', userId],
    )
    await client.query(`insert into group_members (group_id, user_id, role) values ($1,$2,'owner')`, [
      group.rows[0]!.id,
      userId,
    ])
    await client.query(`insert into community_groups (community_id, group_id, added_by) values ($1,$2,$3)`, [
      id,
      group.rows[0]!.id,
      userId,
    ])
    return { id, announcementGroupId: group.rows[0]!.id, announcementConversationId: conversationId }
  })
}

export async function listCommunities(userId: string) {
  const rows = await many<Row>(
    `${SUMMARY} where exists(select 1 from community_members m where m.community_id = cm.id and m.user_id = $1) order by cm.created_at desc`,
    [userId],
  )
  return rows.map((r) => map(r, userId))
}

export async function discoverCommunities(userId: string, q?: string) {
  const params: unknown[] = [userId]
  const clauses = ['cm.is_public = true', 'not exists(select 1 from community_members m where m.community_id = cm.id and m.user_id = $1)']
  if (q) {
    params.push(`%${q.replace(/[%_]/g, '')}%`)
    clauses.push(`(cm.name ilike $${params.length} or cm.description ilike $${params.length})`)
  }
  const rows = await many<Row>(`${SUMMARY} where ${clauses.join(' and ')} order by member_count desc limit 40`, params)
  return rows.map((r) => map(r, userId))
}

export async function getCommunity(communityId: string, userId: string) {
  const rows = await many<Row>(`${SUMMARY} where cm.id = $2`, [userId, communityId])
  if (!rows[0]) throw notFound('Community not found')
  const summary = map(rows[0], userId)
  if (!summary.isPublic && !summary.myRole) throw forbidden('This community is private')
  const groups = await many<{
    id: string
    name: string
    description: string | null
    member_count: string
    conversation_id: string
  }>(
    `select g.id, g.name, g.description, g.conversation_id,
            (select count(*) from group_members gm where gm.group_id = g.id) as member_count
     from community_groups cg join groups g on g.id = cg.group_id where cg.community_id = $1 order by g.name`,
    [communityId],
  )
  const announcements = await many<{ id: string; content: string; author: string | null; created_at: Date }>(
    `select ca.id, ca.content, u.name as author, ca.created_at from community_announcements ca
     left join users u on u.id = ca.author_id where ca.community_id = $1 order by ca.created_at desc limit 30`,
    [communityId],
  )
  return {
    ...summary,
    groups: groups.map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      conversationId: g.conversation_id,
      memberCount: Number(g.member_count),
    })),
    announcements: announcements.map((a) => ({
      id: a.id,
      content: a.content,
      author: a.author,
      createdAt: a.created_at.toISOString(),
    })),
  }
}

async function assertCommunityRole(communityId: string, userId: string, roles: string[]) {
  const row = await one<{ role: string }>(
    `select role from community_members where community_id = $1 and user_id = $2`,
    [communityId, userId],
  )
  if (!row) throw forbidden('Join the community first')
  if (!roles.includes(row.role)) throw forbidden('Only community admins can do this')
  return row
}

export async function joinCommunity(communityId: string, userId: string) {
  const community = await one<{ is_public: boolean }>(`select is_public from communities where id = $1`, [communityId])
  if (!community) throw notFound('Community not found')
  if (!community.is_public) throw forbidden('This community is invite-only')
  await query(
    `insert into community_members (community_id, user_id) values ($1,$2)
     on conflict (community_id, user_id) do nothing`,
    [communityId, userId],
  )
  return { joined: true }
}

export async function inviteToCommunity(communityId: string, actorId: string, userIds: string[]) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  let added = 0
  for (const userId of userIds) {
    const existing = await one(`select 1 from community_members where community_id = $1 and user_id = $2`, [
      communityId,
      userId,
    ])
    if (existing) continue
    await query(`insert into community_members (community_id, user_id) values ($1,$2)`, [communityId, userId])
    added += 1
  }
  return { added }
}

export async function removeMember(communityId: string, actorId: string, userId: string) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  const target = await one<{ role: string }>(`select role from community_members where community_id = $1 and user_id = $2`, [
    communityId,
    userId,
  ])
  if (!target) throw notFound('Member not found')
  if (target.role === 'owner') throw forbidden('The owner cannot be removed')
  await query(`delete from community_members where community_id = $1 and user_id = $2`, [communityId, userId])
  return { removed: true }
}

export async function setMemberRole(communityId: string, actorId: string, userId: string, role: 'admin' | 'member') {
  await assertCommunityRole(communityId, actorId, ['owner'])
  await query(`update community_members set role = $3 where community_id = $1 and user_id = $2`, [communityId, userId, role])
  return { role }
}

export async function listMembers(communityId: string, userId: string) {
  const membership = await one(`select 1 from community_members where community_id = $1 and user_id = $2`, [
    communityId,
    userId,
  ])
  if (!membership) throw forbidden('Join the community first')
  const rows = await many<{ user_id: string; name: string; role: string; joined_at: Date; avatar_key: string | null; about: string | null }>(
    `select cm.user_id, u.name, cm.role, cm.joined_at, mf.storage_key as avatar_key, u.about
     from community_members cm join users u on u.id = cm.user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where cm.community_id = $1 order by case cm.role when 'owner' then 0 when 'admin' then 1 else 2 end, u.name`,
    [communityId],
  )
  return rows.map((r) => ({
    id: r.user_id,
    name: r.name,
    role: r.role,
    about: r.about,
    joinedAt: r.joined_at.toISOString(),
    avatarUrl: r.avatar_key ? `/api/media/by-key/${r.avatar_key}` : null,
  }))
}

export async function linkGroup(communityId: string, actorId: string, groupId: string) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  const group = await one(`select 1 from groups where id = $1`, [groupId])
  if (!group) throw notFound('Group not found')
  const exists = await one(`select 1 from community_groups where community_id = $1 and group_id = $2`, [
    communityId,
    groupId,
  ])
  if (exists) throw conflict('That group is already linked')
  await query(`insert into community_groups (community_id, group_id, added_by) values ($1,$2,$3)`, [
    communityId,
    groupId,
    actorId,
  ])
  return { linked: true }
}

export async function unlinkGroup(communityId: string, actorId: string, groupId: string) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  await query(`delete from community_groups where community_id = $1 and group_id = $2`, [communityId, groupId])
  return { unlinked: true }
}

export async function postAnnouncement(communityId: string, actorId: string, content: string) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  const row = await one<{ id: string }>(
    `insert into community_announcements (community_id, author_id, content) values ($1,$2,$3) returning id`,
    [communityId, actorId, content],
  )
  return { id: row!.id }
}

export async function listEvents(communityId: string, userId: string) {
  const rows = await many<{ id: string; title: string; description: string | null; location: string | null; starts_at: Date; ends_at: Date | null; my_rsvp: string | null; going: string }>(
    `select e.id, e.title, e.description, e.location, e.starts_at, e.ends_at,
            (select response from community_event_rsvps where event_id = e.id and user_id = $2) as my_rsvp,
            (select count(*) from community_event_rsvps where event_id = e.id and response = 'going') as going
     from community_events e where e.community_id = $1 order by e.starts_at asc`,
    [communityId, userId],
  )
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    location: r.location,
    startsAt: r.starts_at.toISOString(),
    endsAt: r.ends_at?.toISOString() ?? null,
    myRsvp: r.my_rsvp,
    going: Number(r.going),
  }))
}

export async function createEvent(
  communityId: string,
  actorId: string,
  input: { title: string; description?: string; location?: string; startsAt: string; endsAt?: string },
) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  const row = await one<{ id: string }>(
    `insert into community_events (community_id, created_by, title, description, location, starts_at, ends_at)
     values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [communityId, actorId, input.title, input.description ?? null, input.location ?? null, input.startsAt, input.endsAt ?? null],
  )
  return { id: row!.id }
}

export async function rsvpEvent(eventId: string, userId: string, response: 'going' | 'maybe' | 'declined') {
  await query(
    `insert into community_event_rsvps (event_id, user_id, response) values ($1,$2,$3)
     on conflict (event_id, user_id) do update set response = excluded.response`,
    [eventId, userId, response],
  )
  return { response }
}

export async function listPolls(communityId: string, userId: string) {
  const rows = await many<{ id: string; question: string; options: string[]; my_vote: number | null; votes: unknown }>(
    `select p.id, p.question, p.options,
            (select option_index from community_poll_votes where poll_id = p.id and user_id = $2) as my_vote,
            coalesce((select json_agg(json_build_object('index', v.option_index, 'count', v.cnt))
                      from (select option_index, count(*) cnt from community_poll_votes where poll_id = p.id group by 1) v), '[]'::json) as votes
     from community_polls p where p.community_id = $1 order by p.created_at desc`,
    [communityId, userId],
  )
  return rows.map((r) => ({
    id: r.id,
    question: r.question,
    options: r.options,
    myVote: r.my_vote,
    votes: r.votes as { index: number; count: number }[],
  }))
}

export async function createPoll(communityId: string, actorId: string, question: string, options: string[]) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  const row = await one<{ id: string }>(
    `insert into community_polls (community_id, question, options, created_by) values ($1,$2,$3,$4) returning id`,
    [communityId, question, JSON.stringify(options), actorId],
  )
  return { id: row!.id }
}

export async function voteCommunityPoll(pollId: string, userId: string, optionIndex: number) {
  await query(
    `insert into community_poll_votes (poll_id, user_id, option_index) values ($1,$2,$3)
     on conflict (poll_id, user_id) do update set option_index = excluded.option_index`,
    [pollId, userId, optionIndex],
  )
  return { voted: true }
}

export async function updateCommunity(communityId: string, actorId: string, patch: { name?: string; description?: string }) {
  await assertCommunityRole(communityId, actorId, ['owner', 'admin'])
  await query(
    `update communities set name = coalesce($2,name), description = coalesce($3,description), updated_at = now() where id = $1`,
    [communityId, patch.name ?? null, patch.description ?? null],
  )
  return { updated: true }
}
