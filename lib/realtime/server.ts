import type { Server as SocketServer, Socket } from 'socket.io'
import { verifySocketTicket } from '@/lib/auth/tokens'
import { one, query } from '@/lib/db'
import { logger } from '@/lib/api/logger'
import { createMessage, markDelivered, markReadReceipts } from '@/lib/services/messages'
import { assertMember } from '@/lib/services/conversations'
import type { ClientToServerEvents, ServerToClientEvents } from './events'

/**
 * Presence backend. Uses Redis when configured so multiple instances agree; otherwise an
 * in-process registry. Both expose the same transition semantics (0<->1 socket edges only).
 */
type PresenceState = Map<string, { sockets: Set<string>; lastSeen: Date }>
const local: PresenceState = new Map()
let redis: import('ioredis').Redis | null = null

async function getRedis() {
  if (redis) return redis
  const url = process.env.REDIS_URL
  if (!url) return null
  try {
    const { default: Redis } = await import('ioredis')
    redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1 })
    await redis.connect()
    return redis
  } catch (error) {
    logger.warn('redis unavailable, falling back to in-process presence', { error: (error as Error).message })
    redis = null
    return null
  }
}

export const presence = {
  async connect(userId: string, socketId: string) {
    const client = await getRedis()
    if (client) {
      const count = await client.hincrby(`presence:${userId}`, 'sockets', 1)
      await client.hset(`presence:${userId}`, 'lastSeen', new Date().toISOString())
      await client.expire(`presence:${userId}`, 86400)
      return count === 1
    }
    const state = local.get(userId) ?? { sockets: new Set(), lastSeen: new Date() }
    state.sockets.add(socketId)
    state.lastSeen = new Date()
    local.set(userId, state)
    return state.sockets.size === 1
  },
  async disconnect(userId: string, socketId: string) {
    const client = await getRedis()
    if (client) {
      const count = await client.hincrby(`presence:${userId}`, 'sockets', -1)
      const lastSeen = new Date().toISOString()
      await client.hset(`presence:${userId}`, 'lastSeen', lastSeen)
      return { empty: count <= 0, lastSeen }
    }
    const state = local.get(userId)
    if (!state) return { empty: true, lastSeen: new Date().toISOString() }
    state.sockets.delete(socketId)
    state.lastSeen = new Date()
    return { empty: state.sockets.size === 0, lastSeen: state.lastSeen.toISOString() }
  },
  async isOnline(userId: string) {
    const client = await getRedis()
    if (client) {
      const raw = await client.hget(`presence:${userId}`, 'sockets')
      return Number(raw ?? 0) > 0
    }
    return (local.get(userId)?.sockets.size ?? 0) > 0
  },
}

type IO = SocketServer<ClientToServerEvents, ServerToClientEvents>
let ioInstance: IO | null = null
let userSockets: ((userId: string) => Promise<string[]>) | null = null

export function getIO() {
  return ioInstance
}

/** Emit an event to every socket of a set of users (used by REST handlers). */
export async function emitToUsers<E extends keyof ServerToClientEvents>(
  userIds: string[],
  event: E,
  payload: Parameters<ServerToClientEvents[E]>[0],
) {
  if (!ioInstance) return
  await Promise.all(
    userIds.map(async (userId) => {
      const sockets = userSockets ? await userSockets(userId) : []
      for (const socketId of sockets) (ioInstance!.to(socketId) as unknown as { emit: (e: string, p: unknown) => void }).emit(event, payload)
    }),
  )
}

export async function emitToRoom<E extends keyof ServerToClientEvents>(
  conversationId: string,
  event: E,
  payload: Parameters<ServerToClientEvents[E]>[0],
) {
  if (!ioInstance) return
  ;(ioInstance.to(`conversation:${conversationId}`) as unknown as { emit: (e: string, p: unknown) => void }).emit(event, payload)
}

/** Emit to a conversation room, optionally skipping the sender's own sockets. */
export async function emitToConversation<E extends keyof ServerToClientEvents>(
  conversationId: string,
  event: E,
  payload: Parameters<ServerToClientEvents[E]>[0],
  exceptUserId?: string,
) {
  if (!ioInstance) return
  const room = `conversation:${conversationId}`
  if (!exceptUserId) {
    ;(ioInstance.to(room) as unknown as { emit: (e: string, p: unknown) => void }).emit(event, payload)
    return
  }
  const sockets = (await userSockets?.(exceptUserId)) ?? []
  let target = ioInstance.to(room)
  for (const id of sockets) target = target.except(id)
  ;(target as unknown as { emit: (e: string, p: unknown) => void }).emit(event, payload)
}

export async function participantsOf(conversationId: string) {
  const rows = await query<{ user_id: string }>(
    `select user_id from conversation_participants where conversation_id = $1 and left_at is null`,
    [conversationId],
  )
  return rows.rows.map((r) => r.user_id)
}

const VALIDATE = {
  conversationId: (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v),
}

/** Attach the full realtime layer to an HTTP server. */
export async function initRealtime(httpServer: import('node:http').Server) {
  const { Server } = await import('socket.io')
  const io: IO = new Server(httpServer, {
    path: '/socket.io',
    cors: { origin: process.env.APP_URL ?? 'http://localhost:3000', credentials: true },
    maxHttpBufferSize: 1e6,
    transports: ['websocket', 'polling'],
  })
  ioInstance = io
  userSockets = async (userId) => {
    const sockets = await io.in(`user:${userId}`).fetchSockets()
    return sockets.map((s) => s.id)
  }

  // Optional multi-instance fan-out.
  if (process.env.REDIS_URL) {
    try {
      const adapterPkg = '@socket.io/redis-adapter'
      const { createAdapter } = (await import(/* webpackIgnore: true */ adapterPkg)) as {
        createAdapter: (pub: unknown, sub: unknown) => never
      }
      const { default: Redis } = await import('ioredis')
      const pub = new Redis(process.env.REDIS_URL)
      const sub = pub.duplicate()
      io.adapter(createAdapter(pub, sub))
      logger.info('socket.io redis adapter enabled')
    } catch (error) {
      logger.warn('redis adapter unavailable; continuing single-instance', { error: (error as Error).message })
    }
  }

  io.use((socket, next) => {
    const ticket = (socket.handshake.auth as { ticket?: string })?.ticket
    const payload = verifySocketTicket(ticket)
    if (!payload) return next(new Error('unauthorized'))
    socket.data.userId = payload.userId
    socket.data.sessionId = payload.sessionId
    socket.data.ticketExp = payload.exp
    next()
  })

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string
    const log = logger.child({ socket: socket.id, userId })

    /**
     * IMPORTANT: all listeners are registered synchronously, before any await. Socket.IO does not
     * buffer inbound events for listeners registered later, so an async handler body that awaits
     * first would silently drop a client's very first `conversation:subscribe`.
     */
    socket.join(`user:${userId}`)
    void onConnected()
    async function onConnected() {
      try {
        const becameOnline = await presence.connect(userId, socket.id)
        if (becameOnline) {
          await query(`update users set presence = 'online', last_seen_at = now() where id = $1`, [userId])
          const rooms = await query<{ conversation_id: string }>(
            `select conversation_id from conversation_participants where user_id = $1 and left_at is null`,
            [userId],
          )
          for (const room of rooms.rows) {
            socket.to(`conversation:${room.conversation_id}`).emit('user:online', { userId })
          }
        }
      } catch (error) {
        log.warn('presence bookkeeping failed', { error: (error as Error).message })
      }
    }

    // Rate limiting per socket for the two write paths that can be abused.
    let messageWindow: number[] = []
    const throttle = (list: number[], limit: number, windowMs: number) => {
      const now = Date.now()
      const recent = list.filter((t) => now - t < windowMs)
      if (recent.length >= limit) return null
      recent.push(now)
      return recent
    }

    socket.on('conversation:subscribe', async ({ conversationId }, ack) => {
      try {
        if (!VALIDATE.conversationId(conversationId)) throw new Error('invalid')
        await assertMember(conversationId, userId)
        socket.join(`conversation:${conversationId}`)
        ack?.({ ok: true })
      } catch (error) {
        log.debug('subscribe denied', { conversationId, error: (error as Error).message })
        socket.emit('error', { code: 'forbidden', message: 'You cannot subscribe to that conversation' })
        ack?.({ ok: false, error: 'forbidden' })
      }
    })

    socket.on('conversation:unsubscribe', ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`)
    })

    socket.on('message:send', async (payload, ack) => {
      try {
        if (!VALIDATE.conversationId(payload?.conversationId)) throw new Error('Invalid conversation')
        messageWindow = throttle(messageWindow, 30, 10_000) ?? (() => { throw new Error('rate_limited') })()
        await assertMember(payload.conversationId, userId)
        const { message, duplicate } = await createMessage({
          conversationId: payload.conversationId,
          senderId: userId,
          type: payload.type ?? 'text',
          content: payload.content ?? null,
          clientNonce: payload.clientNonce,
          replyToId: payload.replyToId,
          attachmentIds: payload.attachmentIds,
        })
        if (!duplicate) {
          io.to(`conversation:${payload.conversationId}`).emit('message:new', {
            conversationId: payload.conversationId,
            message,
          })
        }
        ack?.({ ok: true, message })
      } catch (error) {
        const message = (error as Error).message === 'rate_limited' ? 'Slow down a little' : 'Message could not be sent'
        log.warn('send failed', { error: (error as Error).message })
        ack?.({ ok: false, error: message })
        socket.emit('error', { code: 'send_failed', message })
      }
    })

    const typingTimers = new Map<string, NodeJS.Timeout>()
    socket.on('message:typing', async ({ conversationId }) => {
      if (!VALIDATE.conversationId(conversationId)) return
      const name = (await one<{ name: string }>(`select name from users where id = $1`, [userId]))?.name ?? 'Someone'
      socket.to(`conversation:${conversationId}`).emit('message:typing', { conversationId, userId, name })
      const existing = typingTimers.get(conversationId)
      if (existing) clearTimeout(existing)
      typingTimers.set(
        conversationId,
        setTimeout(() => {
          socket.to(`conversation:${conversationId}`).emit('message:typing:stop', { conversationId, userId })
          typingTimers.delete(conversationId)
        }, 3_000),
      )
    })

    socket.on('message:typing:stop', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('message:typing:stop', { conversationId, userId })
    })

    socket.on('message:delivered', async ({ conversationId, messageIds }) => {
      if (!VALIDATE.conversationId(conversationId) || !Array.isArray(messageIds)) return
      await markDelivered(conversationId, userId, messageIds.slice(0, 200))
      socket.to(`conversation:${conversationId}`).emit('message:delivered', {
        conversationId,
        messageIds,
        userId,
        at: new Date().toISOString(),
      })
    })

    socket.on('message:read', async ({ conversationId, messageIds }) => {
      if (!VALIDATE.conversationId(conversationId) || !Array.isArray(messageIds)) return
      const { receiptsShared } = await markReadReceipts(conversationId, userId, messageIds.slice(0, 200))
      if (receiptsShared) {
        socket.to(`conversation:${conversationId}`).emit('message:read', {
          conversationId,
          messageIds,
          userId,
          readAt: new Date().toISOString(),
        })
      }
    })

    socket.on('presence:ping', async () => {
      await query(`update users set last_seen_at = now() where id = $1`, [userId])
    })

    // ---- call signalling -------------------------------------------------
    socket.on('call:join', async ({ callId }, ack) => {
      const participant = await one<{ id: string }>(
        `select cp.id from call_participants cp where cp.call_id = $1 and cp.user_id = $2 and cp.state in ('invited','joined')`,
        [callId, userId],
      )
      if (!participant) {
        ack?.({ ok: false, error: 'not_participant' })
        return
      }
      socket.join(`call:${callId}`)
      await query(`update call_participants set state = 'joined', joined_at = coalesce(joined_at, now()) where id = $1`, [
        participant.id,
      ])
      const name = (await one<{ name: string }>(`select name from users where id = $1`, [userId]))?.name ?? 'Someone'
      socket.to(`call:${callId}`).emit('call:participant:joined', { callId, participant: { userId, name } })
      ack?.({ ok: true })
    })

    socket.on('call:leave', async ({ callId }) => {
      socket.leave(`call:${callId}`)
      await query(`update call_participants set state = 'left', left_at = now() where call_id = $1 and user_id = $2`, [
        callId,
        userId,
      ])
      socket.to(`call:${callId}`).emit('call:participant:left', { callId, userId })
    })

    socket.on('call:signal', async ({ callId, targetUserId, data }) => {
      const member = await one<{ id: string }>(
        `select id from call_participants where call_id = $1 and user_id = $2`,
        [callId, userId],
      )
      const target = await one<{ id: string }>(
        `select id from call_participants where call_id = $1 and user_id = $2`,
        [callId, targetUserId],
      )
      if (!member || !target) return
      for (const socketId of await userSockets!(targetUserId)) {
        io.to(socketId).emit('call:signal', { callId, fromUserId: userId, data })
      }
    })

    socket.on('disconnect', async () => {
      const { empty, lastSeen } = await presence.disconnect(userId, socket.id)
      if (empty) {
        await query(`update users set presence = 'offline', last_seen_at = $2 where id = $1`, [userId, lastSeen])
        const rooms = await query<{ conversation_id: string }>(
          `select conversation_id from conversation_participants where user_id = $1 and left_at is null`,
          [userId],
        )
        for (const room of rooms.rows) {
          io.to(`conversation:${room.conversation_id}`).emit('user:offline', { userId, lastSeenAt: lastSeen })
        }
      }
    })
  })

  // Ticket expiry: force a reconnect so clients re-mint (documents the contract behaviour).
  setInterval(async () => {
    const sockets = await io.fetchSockets()
    for (const s of sockets) {
      const exp = s.data.ticketExp as number | undefined
      if (exp && exp < Date.now()) s.disconnect(true)
    }
  }, 30_000).unref()

  return io
}
