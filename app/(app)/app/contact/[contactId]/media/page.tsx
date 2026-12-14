import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getContact } from '@/lib/services/contacts'
import { listUserMedia } from '@/lib/services/media'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Shared media' }
export const dynamic = 'force-dynamic'

export default async function ContactMediaPage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params
  const auth = await requireUser(`/app/contact/${contactId}/media`)
  const contact = await getContact(auth.userId, contactId).catch(() => null)
  if (!contact) notFound()
  const media = await listUserMedia(auth.userId)
  return (
    <Page title="Shared media" description={contact.name} back={{ href: `/app/contact/${contactId}`, label: contact.name }}>
      {media.length === 0 ? (
        <EmptyState title="Nothing shared" description="Media you exchanged with this contact appears here." />
      ) : (
        <Panel title={`${media.length} item${media.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {media.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2">
                <a className="min-w-0 flex-1 truncate text-[var(--primary)]" href={item.url}>{item.name}</a>
                <span className="text-[11.5px] tabular-nums text-[var(--muted)]">{formatBytes(item.size)}</span>
                <span className="text-[11.5px] text-[var(--muted)]">{formatDateTime(item.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
