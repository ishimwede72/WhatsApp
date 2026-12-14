import { many, one, withTransaction } from '@/lib/db'
import { forbidden, notFound, unprocessable } from '@/lib/api/errors'
import { assertMember } from './conversations'

export type GroupSummary = {
  id: string
  conversationId: string
  name: string
  description: string | null
  avatarUrl: string | null
  ownerId: string
  memberCount: number
  myRole: string
  createdAt: string
  lastActivity: string | null
}

export async function listGroups(userId: string) {
  const rows = await many<{
    id: string
    conversation_id: string
    name: string
    description: string | null
    avatar_key: string | null
    owner_id: string
    my_role: string
    member_count: string
    created_at: Date
    last_message_at: Date | null
  }>(
    `select g.id, g.conversation_id, g.name, g.description, mf.storage_key as avatar_key, g.owner_id,
            cp.role as my_role, g.created_at, c.last_message_at,
            (select count(*) from group_members gm where gm.group_id = g.id) as member_count
     from groups g
     join conversation_participants cp on cp.conversation_id = g.conversation_id and cp.user_id = $1 and cp.left_at is null
     join conversations c on c.id = g.conversation_id
     left join media_files mf on mf.id = g.avatar_media_id
     order by c.last_message_at desc nulls last, g.created_at desc`,
    [userId],
  )
  return rows.map<GroupSummary>((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    name: r.name,
    description: r.description,
    avatarUrl: r.avatar_key ? `/api/media/by-key/${r.avatar_key}` : null,
    ownerId: r.owner_id,
    memberCount: Number(r.member_count),
    myRole: r.my_role,
    createdAt: r.created_at.toISOString(),
    lastActivity: r.last_message_at?.toISOString() ?? null,
  }))
}

export async function getGroupForUser(groupId: string, userId: string) {
  const group = await one<{ id: string; conversation_id: string; name: string; description: string | null; owner_id: string; invite_code: string | null; avatar_key: string | null }>(
    `select g.id, g.conversation_id, g.name, g.description, g.owner_id, g.invite_code, mf.storage_key as avatar_key
     from groups g left join media_files mf on mf.id = g.avatar_media_id where g.id = $1`,
    [groupId],
  )
  if (!group) throw notFound('Group not found')
  await assertMember(group.conversation_id, userId)
  const members = await many<{
    user_id: string
    name: string
    role: string
    about: string | null
    joined_at: Date
    avatar_key: string | null
  }>(
    `select gm.user_id, u.name, gm.role, u.about, gm.joined_at, mf.storage_key as avatar_key
     from group_members gm join users u on u.id = gm.user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where gm.group_id = $1
     order by case gm.role when 'owner' then 0 when 'admin' then 1 else 2 end, u.name`,
    [groupId],
  )
  const permissions = await many<{ key: string; value: string }>(
    `select key, value from group_permissions where group_id = $1`,
    [groupId],
  )
  return {
    id: group.id,
    conversationId: group.conversation_id,
    name: group.name,
    description: group.description,
    ownerId: group.owner_id,
    inviteCode: group.invite_code,
    avatarUrl: group.avatar_key ? `/api/media/by-key/${group.avatar_key}` : null,
    members: members.map((m) => ({
      id: m.user_id,
      name: m.name,
      role: m.role,
      about: m.about,
      joinedAt: m.joined_at.toISOString(),
      avatarUrl: m.avatar_key ? `/api/media/by-key/${m.avatar_key}` : null,
    })),
    permissions: Object.fromEntries(
      permissions.map((p) => [p.key, p.value]),
    ) as Record<string, string>,
  }
}

async function assertGroupRole(groupId: string, userId: string, roles: string[]) {
  const row = await one<{ role: string; conversation_id: string }>(
    `select gm.role, g.conversation_id from group_members gm join groups g on g.id = gm.group_id
     where gm.group_id = $1 and gm.user_id = $2`,
    [groupId, userId],
  )
  if (!row) throw forbidden('You are not a member of this group')
  if (!roles.includes(row.role)) throw forbidden('Only group admins can do this')
  return row
}

export async function setMemberRole(groupId: string, actorId: string, targetId: string, role: 'admin' | 'member') {
  const actor = await assertGroupRole(groupId, actorId, ['owner', 'admin'])
  const target = await one<{ role: string }>(`select role from group_members where group_id = $1 and user_id = $2`, [
    groupId,
    targetId,
  ])
  if (!target) throw notFound('That person is not in this group')
  if (target.role === 'owner') throw forbidden('The owner role cannot be changed')
  if (actor.role === 'admin' && role === 'admin') {
    // Admins may promote members, but only the owner manages other admins.
    if (target.role === 'admin') throw forbidden('Only the owner can demote an admin')
  }
  await withTransaction(async (client) => {
    await client.query(`update group_members set role = $3 where group_id = $1 and user_id = $2`, [groupId, targetId, role])
    await client.query(
      `update conversation_participants set role = $3 where conversation_id = $1 and user_id = $2`,
      [actor.conversation_id, targetId, role],
    )
  })
  return { role }
}

export async function updateGroup(groupId: string, actorId: string, patch: { name?: string; description?: string }) {
  await assertGroupRole(groupId, actorId, ['owner', 'admin'])
  const group = await one<{ conversation_id: string }>(`select conversation_id from groups where id = $1`, [groupId])
  return withTransaction(async (client) => {
    await client.query(
      `update groups set name = coalesce($2, name), description = coalesce($3, description), updated_at = now() where id = $1`,
      [groupId, patch.name ?? null, patch.description ?? null],
    )
    await client.query(
      `update conversations set title = coalesce($2, title), description = coalesce($3, description) where id = $1`,
      [group!.conversation_id, patch.name ?? null, patch.description ?? null],
    )
    return { updated: true }
  })
}

/**
 * Permission keys are stored snake_case (`send_messages`); the API and forms speak camelCase
 * (`sendMessages`). Accept either spelling and normalise once, here.
 */
export const GROUP_PERMISSION_KEYS = ['edit_group', 'edit_members', 'send_messages', 'add_members', 'approve_members'] as const
export type GroupPermissionKey = (typeof GROUP_PERMISSION_KEYS)[number]

export function permissionKey(input: string): GroupPermissionKey | null {
  const snake = input.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
  const candidate = (GROUP_PERMISSION_KEYS as readonly string[]).includes(snake) ? snake : null
  return candidate as GroupPermissionKey | null
}

export async function setPermissions(groupId: string, actorId: string, entries: Record<string, string>) {
  await assertGroupRole(groupId, actorId, ['owner', 'admin'])
  const normalised: [GroupPermissionKey, string][] = []
  for (const [rawKey, value] of Object.entries(entries)) {
    const key = permissionKey(rawKey)
    if (!key) continue
    if (!['admins', 'everyone'].includes(value)) throw unprocessable(`Invalid value for ${rawKey}`)
    normalised.push([key, value])
  }
  for (const [key, value] of normalised) {
    await one(
      `insert into group_permissions (group_id, key, value) values ($1,$2,$3)
       on conflict (group_id, key) do update set value = excluded.value returning id`,
      [groupId, key, value],
    )
  }
  return { updated: normalised.length }
}

/** True when the group restricts posting to admins and this member is not an admin. */
export async function isPostingRestricted(conversationId: string, userId: string): Promise<boolean> {
  const row = await one<{ value: string }>(
    `select gp.value from group_permissions gp join groups g on g.id = gp.group_id
     where g.conversation_id = $1 and gp.key = 'send_messages'`,
    [conversationId],
  )
  if (row?.value !== 'admins') return false
  const member = await one<{ role: string }>(
    `select gm.role from group_members gm join groups g on g.id = gm.group_id
     where g.conversation_id = $1 and gm.user_id = $2`,
    [conversationId, userId],
  )
  return member ? !['owner', 'admin'].includes(member.role) : false
}

export async function rotateInviteCode(groupId: string, actorId: string) {
  await assertGroupRole(groupId, actorId, ['owner', 'admin'])
  const code = Math.random().toString(36).slice(2, 12)
  await one(`update groups set invite_code = $2 where id = $1 returning id`, [groupId, code])
  return { inviteCode: code }
}

export async function joinByInviteCode(code: string, userId: string) {
  const group = await one<{ id: string; conversation_id: string; name: string }>(
    `select id, conversation_id, name from groups where invite_code = $1`,
    [code],
  )
  if (!group) throw notFound('That invite link is no longer valid')
  await withTransaction(async (client) => {
    await client.query(
      `insert into conversation_participants (conversation_id, user_id) values ($1,$2)
       on conflict (conversation_id, user_id) do update set left_at = null`,
      [group.conversation_id, userId],
    )
    await client.query(
      `insert into group_members (group_id, user_id) values ($1,$2) on conflict (group_id, user_id) do nothing`,
      [group.id, userId],
    )
    await client.query(
      `insert into messages (conversation_id, sender_id, type, content, metadata) values ($1,$2,'system','A member joined via invite link','{"kind":"member_joined"}')`,
      [group.conversation_id, userId],
    )
  })
  return { groupId: group.id, conversationId: group.conversation_id, name: group.name }
}

export async function leaveGroup(groupId: string, userId: string) {
  const row = await one<{ conversation_id: string; role: string }>(
    `select g.conversation_id, gm.role from groups g join group_members gm on gm.group_id = g.id where g.id = $1 and gm.user_id = $2`,
    [groupId, userId],
  )
  if (!row) throw notFound('You are not in this group')
  if (row.role === 'owner') throw forbidden('Transfer ownership before leaving the group')
  await withTransaction(async (client) => {
    await client.query(`delete from group_members where group_id = $1 and user_id = $2`, [groupId, userId])
    await client.query(`update conversation_participants set left_at = now() where conversation_id = $1 and user_id = $2`, [
      row.conversation_id,
      userId,
    ])
  })
  return { left: true }
}

export async function listInvitations(userId: string) {
  const rows = await many<{ id: string; group_id: string; group_name: string; inviter: string; created_at: Date; status: string }>(
    `select gi.id, gi.group_id, g.name as group_name, u.name as inviter, gi.created_at, gi.status
     from group_invitations gi join groups g on g.id = gi.group_id join users u on u.id = gi.inviter_id
     where gi.invitee_id = $1 and gi.status = 'pending' order by gi.created_at desc`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    groupId: r.group_id,
    groupName: r.group_name,
    inviter: r.inviter,
    createdAt: r.created_at.toISOString(),
    status: r.status,
  }))
}

export async function respondToInvitation(invitationId: string, userId: string, accept: boolean) {
  const invite = await one<{ id: string; group_id: string }>(
    `select id, group_id from group_invitations where id = $1 and invitee_id = $2 and status = 'pending'`,
    [invitationId, userId],
  )
  if (!invite) throw notFound('Invitation not found')
  await one(`update group_invitations set status = $2 where id = $1 returning id`, [
    invitationId,
    accept ? 'accepted' : 'declined',
  ])
  if (accept) {
    const group = await one<{ conversation_id: string }>(`select conversation_id from groups where id = $1`, [invite.group_id])
    if (group) {
      await withTransaction(async (client) => {
        await client.query(
          `insert into conversation_participants (conversation_id, user_id) values ($1,$2) on conflict do nothing`,
          [group.conversation_id, userId],
        )
        await client.query(`insert into group_members (group_id, user_id) values ($1,$2) on conflict do nothing`, [
          invite.group_id,
          userId,
        ])
      })
    }
  }
  return { accepted: accept }
}
