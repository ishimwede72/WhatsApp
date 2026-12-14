import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { sharedMedia } from '@/lib/services/search'
import { Page, Panel, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Documents' }
export const dynamic = 'force-dynamic'

export default async function ConversationDocumentsPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/media/documents`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const items = await sharedMedia(conversationId, auth.userId, 'document')

  return (
    <Page title="Documents" description={conversation.title ?? undefined} back={{ href: `/app/chat/${conversationId}/media`, label: 'media' }}>
      <div className="space-y-4">
        {items.length === 0 ? (
          <EmptyState title="Nothing here yet" description="Files of this type will show up as they are shared." />
        ) : (
          <Panel title={`${items.length} item${items.length === 1 ? '' : 's'}`}>
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2">
                  {item.kind === 'image' ? (
                    <Link href={`/app/media/viewer/${item.id}`} className="h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-[var(--divider)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                    </Link>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <a className="block truncate text-[var(--primary)]" href={item.url}>{item.name}</a>
                    <span className="text-[11.5px] text-[var(--muted)]">{formatBytes(item.size)} · {formatDateTime(item.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Note>Documents stream through a signed URL that expires after five minutes.</Note>
      </div>
    </Page>
  )
}
