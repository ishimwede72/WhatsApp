import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listConversations } from '@/lib/services/ai'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Assistant history' }
export const dynamic = 'force-dynamic'

export default async function AiHistoryPage() {
  const auth = await requireUser('/app/ai/history')
  const conversations = await listConversations(auth.userId)
  return (
    <Page title="Assistant history" description={`${conversations.length} conversation${conversations.length === 1 ? '' : 's'}`} back={{ href: '/app/ai', label: 'assistant' }}>
      {conversations.length === 0 ? (
        <EmptyState title="No history" description="Start a conversation and it will be listed here." />
      ) : (
        <Panel>
          <ul className="divide-y divide-[var(--divider)]">
            {conversations.map((conversation) => (
              <li key={conversation.id} className="flex items-center justify-between gap-2 py-2.5">
                <Link href={`/app/ai/chat?conversationId=${conversation.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--primary)]">{conversation.title}</Link>
                <span className="shrink-0 text-[11.5px] text-[var(--muted)]">{formatDateTime(conversation.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
