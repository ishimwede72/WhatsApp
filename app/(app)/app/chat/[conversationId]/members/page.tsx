import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser, getParticipants } from '@/lib/services/conversations'
import { Page, Rows, Row } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'

export const metadata = { title: 'Members' }

export default async function ConversationMembersPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/members`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const participants = await getParticipants(conversationId)
  return (
    <Page title="Members" description={`${participants.length} in this chat`} back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      <Rows>
        {participants.map((p) => (
          <Row
            key={p.user_id}
            icon={<Avatar name={p.name} src={p.avatar_key ? `/api/media/by-key/${p.avatar_key}` : null} size="xs" presence={(p.presence as 'online' | 'away' | 'offline') ?? 'offline'} />}
            title={p.user_id === auth.userId ? `${p.name} (you)` : p.name}
            description={p.about ?? 'No about text'}
            trailing={<Badge tone={p.role === 'member' ? 'neutral' : 'primary'}>{p.role}</Badge>}
            href={`/app/contact/${p.user_id}`}
          />
        ))}
      </Rows>
    </Page>
  )
}
