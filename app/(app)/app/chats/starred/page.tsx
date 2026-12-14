import { Star } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { starredMessages } from '@/lib/services/search'
import { Page, Rows, Row } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Starred messages' }
export const dynamic = 'force-dynamic'

export default async function StarredChatsPage() {
  const auth = await requireUser('/app/chats/starred')
  const items = await starredMessages(auth.userId)
  return (
    <Page title="Starred" description={`${items.length} saved message${items.length === 1 ? '' : 's'}`} back={{ href: '/app/chats', label: 'chats' }}>
      {items.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" aria-hidden />}
          title="No starred messages"
          description="Long-press a message and choose Star to keep it here for later."
        />
      ) : (
        <Rows>
          {items.map((item) => (
            <Row
              key={item.id}
              title={item.conversationTitle}
              description={item.content ?? 'Attachment'}
              meta={formatDateTime(item.createdAt)}
              href={`/app/chat/${item.conversationId}`}
            />
          ))}
        </Rows>
      )}
    </Page>
  )
}
