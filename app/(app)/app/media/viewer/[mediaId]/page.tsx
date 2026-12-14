import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getMediaForUser } from '@/lib/services/media'
import { Page, Panel, Note } from '@/components/layout/page'
import { formatBytes } from '@/lib/utils/format'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Media viewer' }
export const dynamic = 'force-dynamic'

export default async function MediaViewerPage({ params }: { params: Promise<{ mediaId: string }> }) {
  const { mediaId } = await params
  const auth = await requireUser(`/app/media/viewer/${mediaId}`)
  const media = await getMediaForUser(mediaId, auth.userId).catch(() => null)
  if (!media) notFound()
  const src = `/api/media/${mediaId}`
  return (
    <Page title={media.name} description={`${media.kind} · ${formatBytes(media.size)}`} back={{ href: '/app/media', label: 'media' }}>
      <div className="space-y-4">
        <div className="grid place-items-center overflow-hidden rounded-[var(--radius-lg)] bg-black/90 p-2">
          {media.kind === 'image' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={media.name} className="max-h-[70vh] w-auto object-contain" />
          ) : media.kind === 'video' ? (
            <video src={src} controls className="max-h-[70vh] w-full" />
          ) : media.kind === 'voice' || media.kind === 'audio' ? (
            <audio src={src} controls className="w-full" />
          ) : (
            <div className="p-8 text-center text-[13px] text-white/80">
              <p>This file type cannot be previewed in the browser.</p>
              <a className="mt-3 inline-block rounded-[var(--radius-md)] bg-white px-3 py-2 font-semibold text-black" href={`/api/media/${mediaId}/download`}>Download {media.name}</a>
            </div>
          )}
        </div>
        <Panel title="Details">
          <dl className="grid gap-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Type</dt><dd>{media.mimeType}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Size</dt><dd>{formatBytes(media.size)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Uploaded</dt><dd>{formatDateTime(media.createdAt)}</dd></div>
          </dl>
          <a className="mt-2 inline-flex rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 text-[13px] font-semibold" href={`/api/media/${mediaId}/download`}>Download original</a>
        </Panel>
        <Note>Access is checked per request: you must own the file or participate in the chat it was sent to.</Note>
        <p className="text-[12px]"><Link className="text-[var(--primary)]" href="/app/media">Back to media library</Link></p>
      </div>
    </Page>
  )
}
