import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '@/lib/env'

export function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export type SocketTicket = {
  userId: string
  sessionId: string
  deviceId: string | null
  exp: number
}

/** Short-lived signed ticket handed to the browser for the socket handshake. */
export function signSocketTicket(payload: SocketTicket) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', env.SOCKET_TICKET_SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifySocketTicket(ticket: string | undefined | null): SocketTicket | null {
  if (!ticket || !ticket.includes('.')) return null
  const [body, sig] = ticket.split('.')
  if (!body || !sig) return null
  const expected = createHmac('sha256', env.SOCKET_TICKET_SECRET).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SocketTicket
    if (!payload.userId || !payload.sessionId || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

/** HMAC-signed, expiring URL signature used for media downloads. */
export function signUrl(path: string, expiresAtMs: number) {
  const sig = createHmac('sha256', env.SESSION_SECRET).update(`${path}:${expiresAtMs}`).digest('base64url')
  return { sig, exp: Math.floor(expiresAtMs / 1000) }
}

export function verifyUrl(path: string, exp: string | null, sig: string | null) {
  if (!exp || !sig) return false
  const expiresAt = Number(exp) * 1000
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  const expected = createHmac('sha256', env.SESSION_SECRET).update(`${path}:${expiresAt}`).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
