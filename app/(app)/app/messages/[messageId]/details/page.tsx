import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getMessage, messageReceipts } from '@/lib/services/messages'
import { Page, Panel } from '@/components/layout/page'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Message details' }
export const dynamic = 'force-dynamic'

export default async function MessageDetailsPage({ params }: { params: Promise<{ messageId: string }> }) {
  const { messageId } = await params
  const auth = await requireUser(`/app/messages/${messageId}/details`)
  const message = await getMessage(auth.userId, messageId).catch(() => null)
  if (!message) notFound()
  const receipts = await messageReceipts(messageId)
  return (
    <Page title="Message details" back={{ href: `/app/messages/${messageId}`, label: 'message' }}>
      <div className="space-y-4">
        <Panel title="Delivery">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Sent</dt><dd>{formatDateTime(message.createdAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Delivered to</dt><dd>{receipts.delivered.length}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Read by</dt><dd>{receipts.read.length}</dd></div>
          </dl>
        </Panel>
        <Panel title="Recipients">
          {receipts.read.length === 0 && receipts.delivered.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">No receipts recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {receipts.read.map((r) => (
                <li key={`read-${r.userId}`} className="flex justify-between py-2"><span>{r.name}</span><span className="text-[11.5px] text-[var(--success)]">read {formatDateTime(r.at)}</span></li>
              ))}
              {receipts.delivered.filter((d) => !receipts.read.some((r) => r.userId === d.userId)).map((d) => (
                <li key={`delivered-${d.userId}`} className="flex justify-between py-2"><span>{d.name}</span><span className="text-[11.5px] text-[var(--muted)]">delivered {formatDateTime(d.at)}</span></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </Page>
  )
}
