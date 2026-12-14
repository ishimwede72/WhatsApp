import { one, query } from '@/lib/db'
import { badRequest, conflict, notFound } from '@/lib/api/errors'
import { shortCode } from '@/lib/utils/ids'
import { addMinutes } from 'date-fns'

export async function createLinkRequest() {
  const code = shortCode(8).toUpperCase()
  const row = await one<{ id: string; expires_at: Date }>(
    `insert into device_link_requests (code, expires_at) values ($1,$2) returning id, expires_at`,
    [code, addMinutes(new Date(), 2)],
  )
  return { id: row!.id, code, expiresAt: row!.expires_at.toISOString() }
}

export async function getLinkStatus(code: string) {
  const row = await one<{ id: string; status: string; expires_at: Date; user_id: string | null }>(
    `select id, status, expires_at, user_id from device_link_requests where code = $1`,
    [code.toUpperCase()],
  )
  if (!row) throw notFound('That link code is not recognised')
  const expired = row.expires_at.getTime() < Date.now()
  return { status: expired && row.status === 'pending' ? 'expired' : row.status, expiresAt: row.expires_at.toISOString() }
}

/** Called by an already-authenticated device to approve a pairing code. */
export async function approveLink(userId: string, deviceId: string | null, code: string) {
  const row = await one<{ id: string; status: string; expires_at: Date }>(
    `select id, status, expires_at from device_link_requests where code = $1`,
    [code.toUpperCase()],
  )
  if (!row) throw notFound('That link code is not recognised')
  if (row.expires_at.getTime() < Date.now()) throw badRequest('That code expired — generate a new one')
  if (row.status !== 'pending') throw conflict('That code has already been used')
  await query(
    `update device_link_requests set status = 'approved', user_id = $2, approved_by_device_id = $3 where id = $1`,
    [row.id, userId, deviceId],
  )
  return { approved: true }
}
