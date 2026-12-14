import Link from 'next/link'
import { Star } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { starredMessages } from '@/lib/services/search'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Starred messages' }
export const dynamic = 'force-dynamic'

export default async function MessagesStarredPage() {
  const auth = await requireUser('/app/messages/starred')
  const items = await starredMessages(auth.userId)
  return (
    <Page title="Starred messages" description={`${items.length} saved`} back={{ href: '/app/chats', label: 'chats' }}>
      {items.length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" aria-hidden />} title="No starred messages" description="Star a message from any chat to pin it to this list." />
      ) : (
        <Panel>
          <ul className="divide-y divide-[var(--divider)]">
            {items.map((item) => (
              <li key={item.id} className="py-2.5">
                <Link href={`/app/messages/${item.id}`} className="block text-[13.5px] font-medium">{item.content ?? 'Attachment'}</Link>
                <p className="text-[11.5px] text-[var(--muted)]">{item.conversationTitle} · {formatDateTime(item.createdAt)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
