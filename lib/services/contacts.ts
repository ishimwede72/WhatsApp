import { many, one, query } from '@/lib/db'
import { conflict, notFound } from '@/lib/api/errors'

export type ContactDTO = {
  id: string
  userId: string
  name: string
  about: string | null
  avatarUrl: string | null
  isFavorite: boolean
  presence: string
  phone: string | null
  email: string | null
}

export async function listContacts(userId: string, filter: 'all' | 'favorites' = 'all') {
  const rows = await many<{
    id: string
    contact_user_id: string
    name: string
    is_favorite: boolean
    about: string | null
    presence: string
    phone: string | null
    email: string | null
    avatar_key: string | null
  }>(
    `select c.id, c.contact_user_id, c.name, c.is_favorite, u.about, u.presence, u.phone, u.email,
            mf.storage_key as avatar_key
     from contacts c join users u on u.id = c.contact_user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where c.owner_id = $1 ${filter === 'favorites' ? 'and c.is_favorite = true' : ''}
     order by c.is_favorite desc, c.name`,
    [userId],
  )
  return rows.map<ContactDTO>((r) => ({
    id: r.id,
    userId: r.contact_user_id,
    name: r.name,
    about: r.about,
    isFavorite: r.is_favorite,
    presence: r.presence,
    phone: r.phone,
    email: r.email,
    avatarUrl: r.avatar_key ? `/api/media/by-key/${r.avatar_key}` : null,
  }))
}

export async function addContact(userId: string, input: { contactUserId: string; name: string; isFavorite?: boolean }) {
  if (input.contactUserId === userId) throw conflict('You cannot add yourself as a contact')
  const target = await one(`select 1 from users where id = $1 and deleted_at is null`, [input.contactUserId])
  if (!target) throw notFound('That person does not have an account')
  const existing = await one(`select 1 from contacts where owner_id = $1 and contact_user_id = $2`, [
    userId,
    input.contactUserId,
  ])
  if (existing) throw conflict('Already in your contacts')
  const row = await one<{ id: string }>(
    `insert into contacts (owner_id, contact_user_id, name, is_favorite) values ($1,$2,$3,$4) returning id`,
    [userId, input.contactUserId, input.name, input.isFavorite ?? false],
  )
  return { id: row!.id }
}

export async function getContact(userId: string, contactId: string) {
  const row = await one<{
    id: string
    contact_user_id: string
    name: string
    is_favorite: boolean
    about: string | null
    presence: string
    phone: string | null
    email: string | null
    avatar_key: string | null
  }>(
    `select c.id, c.contact_user_id, c.name, c.is_favorite, u.about, u.presence, u.phone, u.email,
            mf.storage_key as avatar_key
     from contacts c join users u on u.id = c.contact_user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where c.id = $1 and c.owner_id = $2`,
    [contactId, userId],
  )
  if (!row) throw notFound('Contact not found')
  const blocked = await one(`select 1 from blocked_users where user_id = $1 and blocked_user_id = $2`, [
    userId,
    row.contact_user_id,
  ])
  return {
    ...row,
    avatarUrl: row.avatar_key ? `/api/media/by-key/${row.avatar_key}` : null,
    blocked: Boolean(blocked),
  }
}

export async function updateContact(
  userId: string,
  contactId: string,
  patch: { name?: string; isFavorite?: boolean },
) {
  await getContact(userId, contactId)
  await query(
    `update contacts set name = coalesce($2,name), is_favorite = coalesce($3,is_favorite), updated_at = now()
     where id = $1 and owner_id = $4`,
    [contactId, patch.name ?? null, patch.isFavorite ?? null, userId],
  )
  return getContact(userId, contactId)
}

export async function deleteContact(userId: string, contactId: string) {
  await getContact(userId, contactId)
  await query(`delete from contacts where id = $1 and owner_id = $2`, [contactId, userId])
  return { deleted: true }
}

export async function listBlocked(userId: string) {
  const rows = await many<{ id: string; blocked_user_id: string; name: string; created_at: Date; avatar_key: string | null }>(
    `select b.id, b.blocked_user_id, u.name, b.created_at, mf.storage_key as avatar_key
     from blocked_users b join users u on u.id = b.blocked_user_id
     left join media_files mf on mf.id = u.avatar_media_id
     where b.user_id = $1 order by b.created_at desc`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    userId: r.blocked_user_id,
    name: r.name,
    blockedAt: r.created_at.toISOString(),
    avatarUrl: r.avatar_key ? `/api/media/by-key/${r.avatar_key}` : null,
  }))
}

/** CSV import: header row required with name + either phone or email. */
export async function importContacts(userId: string, csv: string, dryRun: boolean) {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) throw conflict('CSV needs a header row and at least one contact')
  const header = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const nameIdx = header.indexOf('name')
  const phoneIdx = header.indexOf('phone')
  const emailIdx = header.indexOf('email')
  if (nameIdx === -1 || (phoneIdx === -1 && emailIdx === -1)) {
    throw conflict('CSV must include name and phone or email columns')
  }
  const results: { row: number; name: string; status: string }[] = []
  let imported = 0
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',').map((c) => c.trim())
    const name = cells[nameIdx]
    const phone = phoneIdx >= 0 ? cells[phoneIdx] : null
    const email = emailIdx >= 0 ? cells[emailIdx] : null
    if (!name) {
      results.push({ row: i + 1, name: '', status: 'missing name' })
      continue
    }
    const user = await one<{ id: string }>(
      `select id from users where deleted_at is null and (($1::text is not null and phone = $1) or ($2::text is not null and lower(email) = lower($2))) limit 1`,
      [phone || null, email || null],
    )
    if (!user) {
      results.push({ row: i + 1, name, status: 'no matching account' })
      continue
    }
    const exists = await one(`select 1 from contacts where owner_id = $1 and contact_user_id = $2`, [userId, user.id])
    if (exists) {
      results.push({ row: i + 1, name, status: 'already saved' })
      continue
    }
    if (!dryRun) {
      await query(`insert into contacts (owner_id, contact_user_id, name) values ($1,$2,$3)`, [userId, user.id, name])
      imported += 1
    }
    results.push({ row: i + 1, name, status: dryRun ? 'would import' : 'imported' })
  }
  return { dryRun, imported, results }
}
