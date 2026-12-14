import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser, getParticipants } from '@/lib/services/conversations'
import { listGroups } from '@/lib/services/groups'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'

export const metadata = { title: 'Contact info' }

export default async function ConversationInfoPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/info`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const participants = await getParticipants(conversationId)
  const others = participants.filter((p) => p.user_id !== auth.userId)
  const groups = conversation.type === 'group' ? await listGroups(auth.userId) : []
  const group = groups.find((g) => g.conversationId === conversationId)

  return (
    <Page title={conversation.title ?? 'Conversation'} back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      <div className="space-y-4">
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] py-6">
          <Avatar name={conversation.title ?? 'Chat'} src={conversation.avatarUrl} size="xl" presence={conversation.presence} />
          <p className="text-[16px] font-semibold">{conversation.title}</p>
          <p className="text-[12.5px] text-[var(--text-secondary)]">
            {conversation.type === 'group' ? `${participants.length} members` : others[0]?.about ?? 'No about text'}
          </p>
          {conversation.type === 'direct' && others[0] ? (
            <Link href={`/app/contact/${others[0].user_id}`} className="text-[12.5px] font-semibold text-[var(--primary)]">
              Open contact page
            </Link>
          ) : null}
        </div>
        <Panel title="Details">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Type</dt><dd><Badge tone="neutral">{conversation.type}</Badge></dd></div>
            {group ? <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Group</dt><dd><Link className="font-semibold text-[var(--primary)]" href={`/app/groups/${group.id}`}>{group.name}</Link></dd></div> : null}
          </dl>
        </Panel>
        <Panel title="Shortcuts">
          <ul className="grid gap-1.5 text-[13px]">
            <li><Link className="text-[var(--primary)]" href={`/app/chat/${conversationId}/media`}>Media, links and docs</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/chat/${conversationId}/starred`}>Starred messages</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/chat/${conversationId}/settings`}>Chat settings</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/chat/${conversationId}/theme`}>Chat theme</Link></li>
          </ul>
        </Panel>
      </div>
    </Page>
  )
}
