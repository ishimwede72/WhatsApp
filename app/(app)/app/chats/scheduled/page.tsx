import Link from 'next/link'
import { CalendarClock } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { scheduledMessages } from '@/lib/services/search'
import { Page, Rows, Row, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Scheduled messages' }
export const dynamic = 'force-dynamic'

export default async function ScheduledMessagesPage() {
  const auth = await requireUser('/app/chats/scheduled')
  const items = await scheduledMessages(auth.userId)
  const pending = items.filter((i) => i.status === 'pending')
  return (
    <Page
      title="Scheduled"
      description={`${pending.length} queued message${pending.length === 1 ? '' : 's'}`}
      back={{ href: '/app/chats', label: 'chats' }}
    >
      {items.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-6 w-6" aria-hidden />}
          title="No scheduled messages"
          description="In any conversation, choose “Schedule” instead of send to queue a message for later."
        />
      ) : (
        <>
          <Rows>
            {items.map((item) => (
              <Row
                key={item.id}
                title={item.conversationTitle}
                description={item.content}
                meta={`${item.status} · ${formatDateTime(item.scheduledFor)}`}
                href={`/app/chat/${item.conversationId}`}
              />
            ))}
          </Rows>
          <div className="mt-3">
            <Note>
              The worker delivers queued messages on a one-minute tick when <code>JOBS_INLINE=true</code>. Cancelled
              entries stay listed for your records.
            </Note>
          </div>
        </>
      )}
      <p className="mt-4 text-center text-[12px] text-[var(--text-muted)]">
        <Link href="/app/chats/starred" className="underline hover:text-[var(--text)]">
          See starred messages
        </Link>
      </p>
    </Page>
  )
}
