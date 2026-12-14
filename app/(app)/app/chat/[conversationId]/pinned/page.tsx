import { notFound } from 'next/navigation'
import { Pin } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { pinnedMessages } from '@/lib/services/search'
import { Page, Rows, Row } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Pinned messages' }
export const dynamic = 'force-dynamic'

export default async function ConversationPinnedPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/pinned`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const pins = await pinnedMessages(conversationId, auth.userId)
  return (
    <Page title="Pinned" description={conversation.title ?? undefined} back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      {pins.length === 0 ? (
        <EmptyState icon={<Pin className="h-5 w-5" aria-hidden />} title="No pinned messages" description="Pin important messages so everyone can find them." />
      ) : (
        <Rows>
          {pins.map((pin) => (
            <Row key={pin.id} title={pin.content ?? 'Attachment'} description={pin.name ?? 'Unknown sender'} meta={formatDateTime(pin.created_at)} href={`/app/messages/${pin.id}`} />
          ))}
        </Rows>
      )}
    </Page>
  )
}
