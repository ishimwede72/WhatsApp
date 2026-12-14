import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listUserMediaLibrary } from '@/lib/services/search'
import { storageSummary } from '@/lib/services/media'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { formatDateTime } from '@/lib/utils/time'

const KIND_MAP: Record<string, string[]> = {
  gallery: ['image', 'video'],
  photos: ['image'],
  videos: ['video'],
  audio: ['voice', 'audio'],
  documents: ['document'],
  downloads: [],
  uploads: [],
  links: [],
}

export async function MediaKindSection({ slug, title, description }: { slug: string; title: string; description: string }) {
  const auth = await requireUser(`/app/media/${slug}`)
  const [library, summary] = await Promise.all([listUserMediaLibrary(auth.userId), storageSummary(auth.userId)])

  if (slug === 'storage') {
    const used = summary.reduce((sum, item) => sum + item.bytes, 0)
    return (
      <Page title={title} description={description} back={{ href: '/app/media', label: 'media' }}>
        <div className="space-y-4">
          <Stats items={[
            { label: 'Used', value: formatBytes(used) },
            { label: 'Files', value: String(library.length) },
            { label: 'Kinds', value: String(summary.length) },
            { label: 'Quota', value: '2 GB' },
          ]} />
          <Panel title="By kind">
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {summary.map((item) => (
                <li key={item.kind} className="flex justify-between py-2"><span className="capitalize">{item.kind}</span><span className="tabular-nums">{formatBytes(item.bytes)}</span></li>
              ))}
            </ul>
          </Panel>
          <p className="text-[13px]"><Link className="font-semibold text-[var(--primary)]" href="/app/settings/storage">Open storage settings</Link></p>
        </div>
      </Page>
    )
  }

  if (slug === 'links') {
    return (
      <Page title={title} description="Links are shared per conversation" back={{ href: '/app/media', label: 'media' }}>
        <Note>Links are collected inside each chat under Chat → Media → Links, because link visibility depends on chat membership.</Note>
      </Page>
    )
  }

  const kinds = KIND_MAP[slug] ?? []
  const items = library.filter((file) => kinds.length === 0 || kinds.includes(file.kind))
  const filtered = slug === 'downloads' ? [] : items

  return (
    <Page title={title} description={description} back={{ href: '/app/media', label: 'media' }}>
      {slug === 'downloads' ? (
        <Note>Download history is not stored server-side by design; this build tracks uploads only. Files you received remain accessible from the chat they were sent in.</Note>
      ) : filtered.length === 0 ? (
        <EmptyState title="Nothing here yet" description="Files of this kind will appear as you upload them." />
      ) : (
        <Panel title={`${filtered.length} file${filtered.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {filtered.map((file) => (
              <li key={file.id} className="flex items-center gap-2 py-2">
                <Link href={`/app/media/viewer/${file.id}`} className="min-w-0 flex-1 truncate text-[var(--primary)]">{file.name}</Link>
                <span className="shrink-0 text-[11.5px] tabular-nums text-[var(--muted)]">{formatBytes(file.size)}</span>
                <span className="shrink-0 text-[11.5px] text-[var(--muted)]">{formatDateTime(file.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
