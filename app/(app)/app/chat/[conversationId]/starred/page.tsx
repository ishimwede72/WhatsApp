import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { starredMessages } from '@/lib/services/search'
import { Page, Rows, Row } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Starred in chat' }
export const dynamic = 'force-dynamic'

export default async function ConversationStarredPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/starred`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const items = await starredMessages(auth.userId, conversationId)
  return (
    <Page title="Starred messages" description={conversation.title ?? undefined} back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      {items.length === 0 ? (
        <EmptyState title="Nothing starred here" description="Star a message to keep it within reach." />
      ) : (
        <Rows>
          {items.map((item) => (
            <Row key={item.id} title={item.content ?? 'Attachment'} meta={formatDateTime(item.createdAt)} href={`/app/messages/${item.id}`} />
          ))}
        </Rows>
      )}
    </Page>
  )
}
