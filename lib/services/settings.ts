import { many, one, query } from '@/lib/db'

export type PrivacySettings = {
  lastSeen: 'everyone' | 'contacts' | 'nobody'
  online: 'everyone' | 'contacts' | 'nobody'
  profilePhoto: 'everyone' | 'contacts' | 'nobody'
  about: 'everyone' | 'contacts' | 'nobody'
  status: 'everyone' | 'contacts' | 'contacts_except' | 'selected'
  readReceipts: boolean
  groups: 'everyone' | 'contacts' | 'nobody'
  calls: 'everyone' | 'contacts' | 'nobody'
  disappearingDefault: number | null
}

export async function getPrivacySettings(userId: string): Promise<PrivacySettings> {
  const row = await one<{
    last_seen: string
    online: string
    profile_photo: string
    about: string
    status: string
    read_receipts: boolean
    groups: string
    calls: string
    disappearing_default: number | null
  }>(`select * from privacy_settings where user_id = $1`, [userId])
  return {
    lastSeen: (row?.last_seen ?? 'everyone') as PrivacySettings['lastSeen'],
    online: (row?.online ?? 'everyone') as PrivacySettings['online'],
    profilePhoto: (row?.profile_photo ?? 'everyone') as PrivacySettings['profilePhoto'],
    about: (row?.about ?? 'everyone') as PrivacySettings['about'],
    status: (row?.status ?? 'contacts') as PrivacySettings['status'],
    readReceipts: row?.read_receipts ?? true,
    groups: (row?.groups ?? 'everyone') as PrivacySettings['groups'],
    calls: (row?.calls ?? 'contacts') as PrivacySettings['calls'],
    disappearingDefault: row?.disappearing_default ?? null,
  }
}

const PRIVACY_COLUMNS: Record<string, string> = {
  lastSeen: 'last_seen',
  online: 'online',
  profilePhoto: 'profile_photo',
  about: 'about',
  status: 'status',
  readReceipts: 'read_receipts',
  groups: 'groups',
  calls: 'calls',
  disappearingDefault: 'disappearing_default',
}

export async function updatePrivacySettings(userId: string, patch: Partial<PrivacySettings>) {
  const sets: string[] = []
  const values: unknown[] = []
  let i = 1
  for (const [key, column] of Object.entries(PRIVACY_COLUMNS)) {
    const value = (patch as Record<string, unknown>)[key]
    if (value !== undefined) {
      sets.push(`${column} = $${i++}`)
      values.push(value)
    }
  }
  if (!sets.length) return getPrivacySettings(userId)
  await query(`insert into privacy_settings (user_id) values ($1) on conflict (user_id) do nothing`, [userId])
  values.push(userId)
  await query(`update privacy_settings set ${sets.join(', ')}, updated_at = now() where user_id = $${i}`, values)
  return getPrivacySettings(userId)
}

export type Preferences = {
  theme: 'light' | 'dark' | 'system'
  accent: string
  density: 'comfortable' | 'compact'
  locale: string
  fontScale: number
  reducedMotion: boolean
  sendOnEnter: boolean
  mediaAutodownload: Record<string, boolean>
  notificationSounds: Record<string, boolean>
}

export async function getPreferences(userId: string): Promise<Preferences> {
  const row = await one<{
    theme: string
    accent: string
    density: string
    locale: string
    font_scale: string
    reduced_motion: boolean
    send_on_enter: boolean
    media_autodownload: Record<string, boolean>
    notification_sounds: Record<string, boolean>
  }>(`select * from user_preferences where user_id = $1`, [userId])
  return {
    theme: (row?.theme ?? 'system') as Preferences['theme'],
    accent: row?.accent ?? '#0E7A5F',
    density: (row?.density ?? 'comfortable') as Preferences['density'],
    locale: row?.locale ?? 'en',
    fontScale: Number(row?.font_scale ?? 1),
    reducedMotion: row?.reduced_motion ?? false,
    sendOnEnter: row?.send_on_enter ?? true,
    mediaAutodownload: row?.media_autodownload ?? { photos: true, videos: false, documents: false },
    notificationSounds: row?.notification_sounds ?? { message: true, call: true },
  }
}

export async function updatePreferences(userId: string, patch: Partial<Preferences>) {
  const map: Record<string, string> = {
    theme: 'theme',
    accent: 'accent',
    density: 'density',
    locale: 'locale',
    fontScale: 'font_scale',
    reducedMotion: 'reduced_motion',
    sendOnEnter: 'send_on_enter',
    mediaAutodownload: 'media_autodownload',
    notificationSounds: 'notification_sounds',
  }
  const sets: string[] = []
  const values: unknown[] = []
  let i = 1
  for (const [key, column] of Object.entries(map)) {
    const value = (patch as Record<string, unknown>)[key]
    if (value !== undefined) {
      sets.push(`${column} = $${i++}`)
      values.push(column === 'media_autodownload' || column === 'notification_sounds' ? JSON.stringify(value) : value)
    }
  }
  await query(`insert into user_preferences (user_id) values ($1) on conflict (user_id) do nothing`, [userId])
  if (!sets.length) return getPreferences(userId)
  values.push(userId)
  await query(`update user_preferences set ${sets.join(', ')}, updated_at = now() where user_id = $${i}`, values)
  return getPreferences(userId)
}

export async function getNotificationPreferences(userId: string) {
  const row = await one<{ settings: Record<string, unknown> }>(
    `select settings from notification_preferences where user_id = $1 and scope = 'default'`,
    [userId],
  )
  return {
    desktopEnabled: Boolean(row?.settings?.desktopEnabled ?? true),
    previews: (row?.settings?.previews as string) ?? 'full',
    groupMentionsOnly: Boolean(row?.settings?.groupMentionsOnly ?? false),
    messageSound: true,
    callSound: true,
  }
}

export async function updateNotificationPreferences(userId: string, patch: Record<string, unknown>) {
  const current = await getNotificationPreferences(userId)
  const next = { ...current, ...patch }
  await query(
    `insert into notification_preferences (user_id, scope, settings) values ($1,'default',$2)
     on conflict (user_id, scope) do update set settings = excluded.settings`,
    [userId, JSON.stringify(next)],
  )
  return next
}

export async function getSecurityOverview(userId: string) {
  const security = await one<{ two_step_enabled: boolean; recovery_email: string | null; updated_at: Date }>(
    `select two_step_enabled, recovery_email, updated_at from security_settings where user_id = $1`,
    [userId],
  )
  const sessions = await many<{ id: string; ip: string | null; user_agent: string | null; last_used_at: Date; created_at: Date; device_name: string | null }>(
    `select s.id, s.ip, s.user_agent, s.last_used_at, s.created_at, d.name as device_name
     from sessions s left join devices d on d.id = s.device_id
     where s.user_id = $1 and s.revoked_at is null and s.expires_at > now() order by s.last_used_at desc`,
    [userId],
  )
  const audit = await many<{ id: string; action: string; ip: string | null; created_at: Date }>(
    `select id, action, ip, created_at from audit_logs where user_id = $1 order by created_at desc limit 25`,
    [userId],
  )
  return {
    twoStepEnabled: security?.two_step_enabled ?? false,
    recoveryEmail: security?.recovery_email ?? null,
    sessions: sessions.map((s) => ({
      id: s.id,
      ip: s.ip,
      device: s.device_name ?? s.user_agent?.slice(0, 40) ?? 'Browser',
      lastUsedAt: s.last_used_at.toISOString(),
      createdAt: s.created_at.toISOString(),
    })),
    audit: audit.map((a) => ({ id: a.id, action: a.action, ip: a.ip, createdAt: a.created_at.toISOString() })),
  }
}

export async function listNotifications(userId: string, limit = 40) {
  const rows = await many<{ id: string; type: string; title: string; body: string | null; data: Record<string, unknown>; read_at: Date | null; created_at: Date }>(
    `select id, type, title, body, data, read_at, created_at from notifications
     where user_id = $1 order by created_at desc limit $2`,
    [userId, limit],
  )
  const unread = await one<{ count: string }>(
    `select count(*) as count from notifications where user_id = $1 and read_at is null`,
    [userId],
  )
  return {
    unread: Number(unread?.count ?? 0),
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body,
      data: r.data,
      read: Boolean(r.read_at),
      createdAt: r.created_at.toISOString(),
    })),
  }
}

export async function createNotification(input: {
  userId: string
  type: string
  title: string
  body?: string
  data?: Record<string, unknown>
}) {
  const row = await one<{ id: string }>(
    `insert into notifications (user_id, type, title, body, data) values ($1,$2,$3,$4,$5) returning id`,
    [input.userId, input.type, input.title, input.body ?? null, JSON.stringify(input.data ?? {})],
  )
  try {
    const { emitToUsers } = await import('@/lib/realtime/server')
    await emitToUsers([input.userId], 'notification:new', {
      id: row!.id,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      data: input.data,
    })
  } catch {
    /* realtime is best-effort for notifications */
  }
  return row!.id
}
