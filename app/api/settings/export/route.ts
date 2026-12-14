import { withApi } from '@/lib/api/handler'
import { NextResponse } from 'next/server'
import { getPreferences, getPrivacySettings, getNotificationPreferences } from '@/lib/services/settings'
import { listContacts } from '@/lib/services/contacts'
import { listConversations } from '@/lib/services/conversations'
import { listOwnSessions } from '@/lib/services/auth'

export const runtime = 'nodejs'

/**
 * Account data export. This returns the server-side account data the app actually stores.
 * Message bodies are not bulk-exported for other participants' privacy; per-chat export lives
 * inside each conversation.
 */
export const GET = withApi({ auth: 'required', limit: { limit: 3, windowMs: 3600_000 } }, async (ctx) => {
  const [appearance, privacy, notifications, contacts, conversations, sessions] = await Promise.all([
    getPreferences(ctx.auth.userId),
    getPrivacySettings(ctx.auth.userId),
    getNotificationPreferences(ctx.auth.userId),
    listContacts(ctx.auth.userId),
    listConversations(ctx.auth.userId, 'all'),
    listOwnSessions(ctx.auth.userId, ctx.auth.sessionId),
  ])
  const payload = {
    exportedAt: new Date().toISOString(),
    account: { id: ctx.auth.userId, name: ctx.auth.user.name, email: ctx.auth.user.email },
    preferences: { appearance, privacy, notifications },
    contacts,
    conversations: conversations.map((c) => ({ id: c.id, title: c.title, type: c.type, unreadCount: c.unreadCount })),
    sessions,
  }
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'content-type': 'application/json',
      'content-disposition': `attachment; filename="whatsapp-account-${ctx.auth.userId.slice(0, 8)}.json"`,
    },
  })
})
