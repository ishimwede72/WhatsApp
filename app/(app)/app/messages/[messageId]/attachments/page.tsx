import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getMessage } from '@/lib/services/messages'
import { many } from '@/lib/db'
import { Page, Panel } from '@/components/layout/page'
import { formatBytes } from '@/lib/utils/format'

export const metadata = { title: 'Attachments' }
export const dynamic = 'force-dynamic'

export default async function MessageAttachmentsPage({ params }: { params: Promise<{ messageId: string }> }) {
  const { messageId } = await params
  const auth = await requireUser(`/app/messages/${messageId}/attachments`)
  const message = await getMessage(auth.userId, messageId).catch(() => null)
  if (!message) notFound()
  const files = await many<{ id: string; original_name: string; size_bytes: string; mime_type: string; kind: string }>(
    `select mf.id, mf.original_name, mf.size_bytes, mf.mime_type, mf.kind from message_attachments ma
     join media_files mf on mf.id = ma.media_id where ma.message_id = $1`,
    [messageId],
  )
  return (
    <Page title="Attachments" back={{ href: `/app/messages/${messageId}`, label: 'message' }}>
      {files.length === 0 ? (
        <Panel>
          <p className="text-[13px] text-[var(--text-secondary)]">This message has no attachments.</p>
        </Panel>
      ) : (
        <Panel title={`${files.length} file${files.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <a className="block truncate text-[var(--primary)]" href={`/api/media/${file.id}/download`}>{file.original_name}</a>
                  <span className="text-[11.5px] text-[var(--muted)]">{file.mime_type} · {formatBytes(Number(file.size_bytes))}</span>
                </div>
                <a className="shrink-0 text-[11.5px] font-semibold text-[var(--primary)]" href={`/app/media/viewer/${file.id}`}>View</a>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
