import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { listStatusReplies } from '@/lib/services/status'
import { Page, Rows, Row } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Status reactions' }
export const dynamic = 'force-dynamic'

export default async function StatusRepliesPage({ params }: { params: Promise<{ statusId: string }> }) {
  const { statusId } = await params
  const auth = await requireUser(`/app/status/${statusId}/replies`)
  const reactions = await listStatusReplies(statusId, auth.userId).catch(() => null)
  if (!reactions) notFound()
  return (
    <Page title="Reactions" description={`${reactions.length} reaction${reactions.length === 1 ? '' : 's'}`} back={{ href: `/app/status/${statusId}`, label: 'status' }}>
      {reactions.length === 0 ? (
        <EmptyState title="No reactions yet" description="Reactions on your status are collected here." />
      ) : (
        <Rows>
          {reactions.map((reaction) => (
            <Row key={reaction.id} title={`${reaction.emoji} ${reaction.name}`} meta={formatDateTime(reaction.createdAt)} href={`/app/contact/${reaction.userId}`} />
          ))}
        </Rows>
      )}
    </Page>
  )
}
