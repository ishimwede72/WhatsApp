import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listUserMediaLibrary } from '@/lib/services/search'
import { storageSummary } from '@/lib/services/media'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'

export const metadata = { title: 'Media' }
export const dynamic = 'force-dynamic'

export default async function MediaPage() {
  const auth = await requireUser('/app/media')
  const [library, summary] = await Promise.all([listUserMediaLibrary(auth.userId), storageSummary(auth.userId)])
  const used = summary.reduce((sum, item) => sum + item.bytes, 0)
  return (
    <Page title="Media" description="Everything you uploaded">
      <div className="space-y-4">
        <Stats items={[
          { label: 'Files', value: String(library.length) },
          { label: 'Used', value: formatBytes(used) },
          { label: 'Photos', value: String(summary.find((s) => s.kind === 'image')?.count ?? 0) },
          { label: 'Documents', value: String(summary.find((s) => s.kind === 'document')?.count ?? 0) },
        ]} />
        <div className="flex flex-wrap gap-2 text-[12.5px]">
          {['gallery', 'photos', 'videos', 'audio', 'documents', 'links', 'downloads', 'uploads', 'storage'].map((slug) => (
            <Link key={slug} href={`/app/media/${slug}`} className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium capitalize">{slug}</Link>
          ))}
        </div>
        {library.length === 0 ? (
          <EmptyState title="No media yet" description="Files you upload in chats or statuses are collected here." />
        ) : (
          <Panel title="Recent uploads">
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {library.slice(0, 12).map((file) => (
                <li key={file.id} className="flex items-center gap-2 py-2">
                  <Link href={`/app/media/viewer/${file.id}`} className="min-w-0 flex-1 truncate text-[var(--primary)]">{file.name}</Link>
                  <span className="text-[11.5px] tabular-nums text-[var(--muted)]">{formatBytes(file.size)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Note>Media is served through signed URLs that expire after five minutes.</Note>
      </div>
    </Page>
  )
}
