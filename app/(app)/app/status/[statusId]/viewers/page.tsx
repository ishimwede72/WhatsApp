import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { listViewers } from '@/lib/services/status'
import { Page, Rows, Row } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Status viewers' }
export const dynamic = 'force-dynamic'

export default async function StatusViewersPage({ params }: { params: Promise<{ statusId: string }> }) {
  const { statusId } = await params
  const auth = await requireUser(`/app/status/${statusId}/viewers`)
  const viewers = await listViewers(statusId, auth.userId).catch(() => null)
  if (!viewers) notFound()
  return (
    <Page title="Viewers" description={`${viewers.length} seen`} back={{ href: `/app/status/${statusId}`, label: 'status' }}>
      {viewers.length === 0 ? (
        <EmptyState title="No views yet" description="Views appear as your contacts open this status." />
      ) : (
        <Rows>
          {viewers.map((viewer) => (
            <Row key={viewer.id} icon={<Avatar name={viewer.name} src={viewer.avatarUrl} size="xs" />} title={viewer.name} meta={formatDateTime(viewer.viewedAt)} href={`/app/contact/${viewer.id}`} />
          ))}
        </Rows>
      )}
    </Page>
  )
}
