import { many, one, query, withTransaction } from '@/lib/db'
import { conflict, forbidden, notFound, unprocessable } from '@/lib/api/errors'
import { iceServers } from '@/lib/env'
import { shortCode } from '@/lib/utils/ids'

export type CallSummary = {
  id: string
  type: 'voice' | 'video'
  status: string
  direction: 'incoming' | 'outgoing'
  peerName: string
  peerId: string | null
  startedAt: string
  durationSeconds: number | null
  conversationId: string | null
}

export async function startCall(
  initiatorId: string,
  input: { conversationId?: string; participantIds?: string[]; type: 'voice' | 'video'; linkCode?: string },
) {
  const conversationId = input.conversationId ?? null
  let participantIds = input.participantIds ?? []

  if (input.linkCode) {
    const link = await one<{ id: string; join_policy: string; expires_at: Date | null }>(
      `select id, join_policy, expires_at from call_links where code = $1`,
      [input.linkCode],
    )
    if (!link) throw notFound('That call link is not valid')
    if (link.expires_at && link.expires_at.getTime() < Date.now()) throw unprocessable('That call link has expired')
    participantIds = [initiatorId]
  } else if (conversationId) {
    const members = await many<{ user_id: string }>(
      `select user_id from conversation_participants where conversation_id = $1 and left_at is null`,
      [conversationId],
    )
    if (!members.some((m) => m.user_id === initiatorId)) throw forbidden('You are not part of this conversation')
    participantIds = members.map((m) => m.user_id)
  } else {
    participantIds = [...new Set([initiatorId, ...participantIds])]
  }

  if (participantIds.length > 4 && !input.linkCode) {
    throw unprocessable('Group calls are limited to 4 participants on this deployment (mesh topology)')
  }

  const call = await withTransaction(async (client) => {
    const inserted = await client.query<{ id: string; started_at: Date }>(
      `insert into calls (conversation_id, initiator_id, type, status, topology)
       values ($1,$2,$3,'ringing',$4) returning id, started_at`,
      [conversationId, initiatorId, input.type, participantIds.length > 2 ? 'mesh' : 'p2p'],
    )
    const id = inserted.rows[0]!.id
    for (const userId of participantIds) {
      await client.query(
        `insert into call_participants (call_id, user_id, state, is_video) values ($1,$2,$3,$4)
         on conflict (call_id, user_id) do nothing`,
        [id, userId, userId === initiatorId ? 'joined' : 'invited', input.type === 'video'],
      )
    }
    await client.query(
      `insert into call_events (call_id, user_id, type, payload) values ($1,$2,'created',$3)`,
      [id, initiatorId, JSON.stringify({ type: input.type, participants: participantIds.length })],
    )
    return { id, startedAt: inserted.rows[0]!.started_at }
  })

  const initiator = await one<{ name: string }>(`select name from users where id = $1`, [initiatorId])
  const { emitToUsers } = await import('@/lib/realtime/server')
  await emitToUsers(
    participantIds.filter((id) => id !== initiatorId),
    'call:incoming',
    {
      callId: call.id,
      conversationId,
      from: { id: initiatorId, name: initiator?.name ?? 'Someone' },
      type: input.type,
    },
  )

  return { callId: call.id, conversationId, iceServers: iceServers(), participants: participantIds }
}

export async function getCall(callId: string, userId: string) {
  const call = await one<{
    id: string
    conversation_id: string | null
    initiator_id: string
    type: 'voice' | 'video'
    status: string
    topology: string
    started_at: Date
    answered_at: Date | null
    ended_at: Date | null
    duration_seconds: number | null
  }>(`select * from calls where id = $1`, [callId])
  if (!call) throw notFound('Call not found')
  const participants = await many<{
    user_id: string
    name: string
    state: string
    is_muted: boolean
    is_video: boolean
    joined_at: Date | null
    left_at: Date | null
    avatar_key: string | null
  }>(
    `select cp.user_id, u.name, cp.state, cp.is_muted, cp.is_video, cp.joined_at, cp.left_at, mf.storage_key as avatar_key
     from call_participants cp join users u on u.id = cp.user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where cp.call_id = $1 order by cp.joined_at nulls last`,
    [callId],
  )
  if (!participants.some((p) => p.user_id === userId) && call.initiator_id !== userId) {
    throw forbidden('You are not part of this call')
  }
  return {
    id: call.id,
    conversationId: call.conversation_id,
    initiatorId: call.initiator_id,
    type: call.type,
    status: call.status,
    topology: call.topology,
    startedAt: call.started_at.toISOString(),
    answeredAt: call.answered_at?.toISOString() ?? null,
    endedAt: call.ended_at?.toISOString() ?? null,
    durationSeconds: call.duration_seconds,
    isInitiator: call.initiator_id === userId,
    iceServers: iceServers(),
    participants: participants.map((p) => ({
      id: p.user_id,
      name: p.name,
      state: p.state,
      isMuted: p.is_muted,
      isVideo: p.is_video,
      joinedAt: p.joined_at?.toISOString() ?? null,
      leftAt: p.left_at?.toISOString() ?? null,
      avatarUrl: p.avatar_key ? `/api/media/by-key/${p.avatar_key}` : null,
    })),
  }
}

export async function transitionCall(
  callId: string,
  userId: string,
  action: 'accept' | 'reject' | 'end' | 'mute' | 'unmute' | 'video-on' | 'video-off',
) {
  const call = await one<{ id: string; initiator_id: string; status: string; answered_at: Date | null; started_at: Date; conversation_id: string | null }>(
    `select id, initiator_id, status, answered_at, started_at, conversation_id from calls where id = $1`,
    [callId],
  )
  if (!call) throw notFound('Call not found')
  const participant = await one<{ state: string }>(
    `select state from call_participants where call_id = $1 and user_id = $2`,
    [callId, userId],
  )
  if (!participant) throw forbidden('You are not part of this call')
  if (call.status === 'ended' && action !== 'end') throw unprocessable('This call has already ended')

  const { emitToUsers } = await import('@/lib/realtime/server')
  const recipients = (
    await many<{ user_id: string }>(`select user_id from call_participants where call_id = $1`, [callId])
  ).map((r) => r.user_id)

  switch (action) {
    case 'accept': {
      await query(`update call_participants set state = 'joined', joined_at = coalesce(joined_at, now()) where call_id = $1 and user_id = $2`, [callId, userId])
      await query(
        `update calls set status = 'active', answered_at = coalesce(answered_at, now()) where id = $1`,
        [callId],
      )
      await query(`insert into call_events (call_id, user_id, type) values ($1,$2,'accepted')`, [callId, userId])
      await emitToUsers(recipients, 'call:accepted', { callId, userId })
      return { status: 'active' as const }
    }
    case 'reject': {
      await query(`update call_participants set state = 'rejected', left_at = now() where call_id = $1 and user_id = $2`, [callId, userId])
      await query(
        `update calls set status = case when $3 = initiator_id then 'rejected' else status end where id = $1`,
        [callId, userId],
      )
      // If nobody joined, close the call entirely.
      const joined = await one<{ count: string }>(
        `select count(*) as count from call_participants where call_id = $1 and state = 'joined'`,
        [callId],
      )
      if (Number(joined?.count ?? 0) <= 1) {
        await query(`update calls set status = 'ended', ended_at = now(), ended_by = $2 where id = $1`, [callId, userId])
      }
      await emitToUsers(recipients, 'call:rejected', { callId, userId })
      return { status: 'rejected' as const }
    }
    case 'end': {
      const answeredAt = call.answered_at ?? null
      const duration = answeredAt ? Math.max(0, Math.round((Date.now() - answeredAt.getTime()) / 1000)) : 0
      const finalStatus = answeredAt ? 'ended' : 'missed'
      await query(
        `update calls set status = $2, ended_at = now(), ended_by = $3, duration_seconds = $4 where id = $1`,
        [callId, finalStatus, userId, duration],
      )
      await query(`update call_participants set state = 'left', left_at = now() where call_id = $1 and state in ('joined','invited')`, [callId])
      await query(`insert into call_events (call_id, user_id, type, payload) values ($1,$2,'ended',$3)`, [
        callId,
        userId,
        JSON.stringify({ duration }),
      ])
      await emitToUsers(recipients, 'call:ended', { callId, userId, reason: finalStatus })
      if (call.conversation_id) {
        const { createMessage } = await import('./messages')
        await createMessage({
          conversationId: call.conversation_id,
          senderId: call.initiator_id,
          type: 'system',
          content: answeredAt ? `Call ended · ${Math.floor(duration / 60)}m ${duration % 60}s` : 'Missed call',
          clientNonce: `call-${callId}`,
          metadata: { kind: 'call', callId },
        }).catch(() => undefined)
      }
      return { status: finalStatus as string }
    }
    case 'mute':
    case 'unmute': {
      await query(`update call_participants set is_muted = $3 where call_id = $1 and user_id = $2`, [
        callId,
        userId,
        action === 'mute',
      ])
      return { muted: action === 'mute' }
    }
    case 'video-on':
    case 'video-off': {
      await query(`update call_participants set is_video = $3 where call_id = $1 and user_id = $2`, [
        callId,
        userId,
        action === 'video-on',
      ])
      return { video: action === 'video-on' }
    }
    default:
      throw conflict('Unknown action')
  }
}

export async function callHistory(userId: string, filter: 'all' | 'missed' | 'incoming' | 'outgoing' = 'all') {
  const rows = await many<{
    id: string
    type: 'voice' | 'video'
    status: string
    started_at: Date
    duration_seconds: number | null
    initiator_id: string
    conversation_id: string | null
    peer_name: string | null
    peer_id: string | null
  }>(
    `select c.id, c.type, c.status, c.started_at, c.duration_seconds, c.initiator_id, c.conversation_id,
            (select u.name from call_participants cp join users u on u.id = cp.user_id
              where cp.call_id = c.id and cp.user_id <> $1 limit 1) as peer_name,
            (select cp.user_id from call_participants cp
              where cp.call_id = c.id and cp.user_id <> $1 limit 1) as peer_id
     from calls c
     where exists(select 1 from call_participants cp where cp.call_id = c.id and cp.user_id = $1)
       ${filter === 'missed' ? `and c.status = 'missed'` : ''}
       ${filter === 'incoming' ? `and c.initiator_id <> $1` : ''}
       ${filter === 'outgoing' ? `and c.initiator_id = $1` : ''}
     order by c.started_at desc limit 100`,
    [userId],
  )
  return rows.map<CallSummary>((r) => ({
    id: r.id,
    type: r.type,
    status: r.status,
    direction: r.initiator_id === userId ? 'outgoing' : 'incoming',
    peerName: r.peer_name ?? 'Unknown',
    peerId: r.peer_id,
    startedAt: r.started_at.toISOString(),
    durationSeconds: r.duration_seconds,
    conversationId: r.conversation_id,
  }))
}

export async function createCallLink(
  userId: string,
  input: { title?: string; joinPolicy: 'open' | 'approval'; expiresInHours?: number; maxParticipants?: number },
) {
  const code = `call-${shortCode(9)}`
  const expiresAt = input.expiresInHours ? new Date(Date.now() + input.expiresInHours * 3600_000) : null
  const row = await one<{ id: string }>(
    `insert into call_links (code, creator_id, title, join_policy, expires_at, max_participants)
     values ($1,$2,$3,$4,$5,$6) returning id`,
    [code, userId, input.title ?? 'Call link', input.joinPolicy, expiresAt, input.maxParticipants ?? 4],
  )
  return { id: row!.id, code, url: `/app/calls/join?code=${code}`, expiresAt: expiresAt?.toISOString() ?? null }
}

export async function listCallLinks(userId: string) {
  const rows = await many<{ id: string; code: string; title: string | null; join_policy: string; expires_at: Date | null; created_at: Date }>(
    `select id, code, title, join_policy, expires_at, created_at from call_links where creator_id = $1 order by created_at desc`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    title: r.title,
    joinPolicy: r.join_policy,
    url: `/app/calls/join?code=${r.code}`,
    expiresAt: r.expires_at?.toISOString() ?? null,
    createdAt: r.created_at.toISOString(),
  }))
}

export async function callTimeline(callId: string, userId: string) {
  await getCall(callId, userId)
  const rows = await many<{ id: string; type: string; user_id: string | null; payload: Record<string, unknown>; created_at: Date; name: string | null }>(
    `select ce.id, ce.type, ce.user_id, ce.payload, ce.created_at, u.name
     from call_events ce left join users u on u.id = ce.user_id
     where ce.call_id = $1 order by ce.created_at asc`,
    [callId],
  )
  return rows.map((r) => ({ id: r.id, type: r.type, user: r.name, payload: r.payload, createdAt: r.created_at.toISOString() }))
}
