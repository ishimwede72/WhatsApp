import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Eye, Heart } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getStatus } from '@/lib/services/status'
import { Page, Panel, Note } from '@/components/layout/page'
import { StatusViewer } from '@/components/status/status-viewer'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Status' }
export const dynamic = 'force-dynamic'

export default async function StatusDetailPage({ params }: { params: Promise<{ statusId: string }> }) {
  const { statusId } = await params
  const auth = await requireUser(`/app/status/${statusId}`)
  const status = await getStatus(statusId, auth.userId).catch(() => null)
  if (!status) notFound()
  return (
    <Page title="Status" back={{ href: '/app/updates', label: 'updates' }}>
      <div className="space-y-4">
        <StatusViewer status={status} currentUserId={auth.userId} />
        <Panel title="Details">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Posted</dt><dd>{formatDateTime(status.createdAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Expires</dt><dd>{formatDateTime(status.expiresAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Type</dt><dd>{status.type}</dd></div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-3 text-[12.5px]">
            {status.isMine ? <Link className="flex items-center gap-1 font-semibold text-[var(--primary)]" href={`/app/status/${status.id}/viewers`}><Eye className="h-3.5 w-3.5" aria-hidden /> Viewers</Link> : null}
            {status.isMine ? <Link className="flex items-center gap-1 font-semibold text-[var(--primary)]" href={`/app/status/${status.id}/replies`}><Heart className="h-3.5 w-3.5" aria-hidden /> Reactions</Link> : null}
          </div>
        </Panel>
        <Note>Viewing a status records a view for the author unless it is your own status.</Note>
      </div>
    </Page>
  )
}
