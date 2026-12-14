import Link from 'next/link'
import { Clock } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { scheduledMessages } from '@/lib/services/search'
import { Page, Panel } from '@/components/layout/page'
import { Badge, EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'
import { ScheduledMessageActions } from '@/components/chat/scheduled-message-actions'

export const metadata = { title: 'Scheduled messages' }
export const dynamic = 'force-dynamic'

export default async function ScheduledMessagesPage() {
  const auth = await requireUser('/app/messages/scheduled')
  const items = await scheduledMessages(auth.userId)
  return (
    <Page title="Scheduled messages" description={`${items.length} pending`} back={{ href: '/app/chats', label: 'chats' }}>
      {items.length === 0 ? (
        <EmptyState icon={<Clock className="h-6 w-6" aria-hidden />} title="Nothing scheduled" description="Compose a message and choose Schedule to queue it for later." />
      ) : (
        <Panel>
          <ul className="divide-y divide-[var(--divider)]">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{item.content || 'Attachment'}</p>
                  <p className="text-[11.5px] text-[var(--muted)]">{item.conversationTitle} · sends {formatDateTime(item.scheduledFor)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone="info">{item.status}</Badge>
                  <ScheduledMessageActions messageId={item.id} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11.5px] text-[var(--muted)]"><Link className="text-[var(--primary)]" href="/app/settings/chats">Delivery timing follows your device clock</Link></p>
        </Panel>
      )}
    </Page>
  )
}
