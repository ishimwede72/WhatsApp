import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FileText, Image as ImageIcon, Link2, Music, Video } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getConversationForUser } from '@/lib/services/conversations'
import { sharedLinks, sharedMedia } from '@/lib/services/search'
import { Page, Panel, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Media' }
export const dynamic = 'force-dynamic'

export default async function ConversationMediaPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  const auth = await requireUser(`/app/chat/${conversationId}/media`)
  const conversation = await getConversationForUser(conversationId, auth.userId)
  if (!conversation) notFound()
  const [media, links] = await Promise.all([sharedMedia(conversationId, auth.userId), sharedLinks(conversationId, auth.userId)])
  const grouped = {
    photos: media.filter((m) => m.kind === 'image'),
    videos: media.filter((m) => m.kind === 'video'),
    audio: media.filter((m) => m.kind === 'voice' || m.kind === 'audio'),
    documents: media.filter((m) => m.kind === 'document'),
  }

  return (
    <Page title="Media in this chat" back={{ href: `/app/chat/${conversationId}`, label: 'chat' }}>
      <div className="space-y-4">
        <Panel title={`Photos · ${grouped.photos.length}`}>
          {grouped.photos.length ? (
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {grouped.photos.map((photo) => (
                <Link key={photo.id} href={`/app/media/viewer/${photo.id}`} className="group relative aspect-square overflow-hidden rounded-[var(--radius-sm)] bg-[var(--divider)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.previewUrl} alt={photo.name} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={<ImageIcon className="h-5 w-5" aria-hidden />} title="No photos yet" description="Photos shared in this chat appear here." />
          )}
        </Panel>

        <Panel title={`Documents · ${grouped.documents.length}`}>
          {grouped.documents.length ? (
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {grouped.documents.map((doc) => (
                <li key={doc.id} className="flex items-center gap-2 py-2">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
                  <a className="min-w-0 flex-1 truncate text-[var(--primary)]" href={doc.url}>{doc.name}</a>
                  <span className="shrink-0 text-[11.5px] tabular-nums text-[var(--muted)]">{formatBytes(doc.size)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)]">No documents shared in this chat.</p>
          )}
        </Panel>

        <Panel title={`Audio · ${grouped.audio.length}`}>
          {grouped.audio.length ? (
            <ul className="space-y-2">
              {grouped.audio.map((clip) => (
                <li key={clip.id} className="flex items-center gap-2 text-[13px]">
                  <Music className="h-4 w-4 text-[var(--muted)]" aria-hidden />
                  <a className="min-w-0 flex-1 truncate text-[var(--primary)]" href={clip.url}>{clip.name}</a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)]">No voice notes or audio in this chat.</p>
          )}
        </Panel>

        <Panel title={`Links · ${links.length}`}>
          {links.length ? (
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {links.slice(0, 40).map((link) => (
                <li key={link.id} className="py-2">
                  <a className="block truncate text-[var(--primary)]" href={link.url} rel="noreferrer noopener" target="_blank">{link.url}</a>
                  <span className="text-[11.5px] text-[var(--muted)]">{link.senderName ?? 'Unknown'} · {formatDateTime(link.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]"><Link2 className="h-4 w-4" aria-hidden /> No links shared yet.</p>
          )}
        </Panel>
        <Note>Videos ({grouped.videos.length}) open in the media viewer with native controls. Attachments are served through signed, expiring URLs.</Note>
        <Video className="hidden" aria-hidden />
      </div>
    </Page>
  )
}
