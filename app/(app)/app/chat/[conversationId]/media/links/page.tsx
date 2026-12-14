import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { sharedLinks } from '@/lib/services/search'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Links' }
export const dynamic = 'force-dynamic'

export default async function ConversationLinksPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/media/links`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const links = await sharedLinks(conversationId, auth.userId)
  return (
    <Page title="Links" description={conversation.title ?? undefined} back={{ href: `/app/chat/${conversationId}/media`, label: 'media' }}>
      {links.length === 0 ? (
        <EmptyState title="No links yet" description="Links pasted in this chat are collected here." />
      ) : (
        <Panel title={`${links.length} link${links.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {links.map((link) => (
              <li key={link.id} className="py-2">
                <a className="block truncate text-[var(--primary)]" href={link.url} target="_blank" rel="noreferrer noopener">{link.url}</a>
                <span className="text-[11.5px] text-[var(--muted)]">{link.senderName ?? 'Unknown'} · {formatDateTime(link.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
