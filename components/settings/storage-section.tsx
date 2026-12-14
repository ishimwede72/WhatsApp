import { requireUser } from '@/lib/auth/session'
import { listUserMediaLibrary } from '@/lib/services/search'
import { storageSummary } from '@/lib/services/media'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import { formatDateTime } from '@/lib/utils/time'
import { MediaDeleteButton } from './media-delete-button'

export async function StorageSection({ slug, title, description }: { slug: string; title: string; description: string }) {
  const auth = await requireUser(`/app/settings/storage/${slug}`)
  const [library, summary] = await Promise.all([listUserMediaLibrary(auth.userId), storageSummary(auth.userId)])
  const used = summary.reduce((sum, item) => sum + item.bytes, 0)

  if (slug === 'overview' || slug === 'data-usage') {
    const totalCount = summary.reduce((sum, item) => sum + item.count, 0)
    return (
      <Page title={title} description={description} back={{ href: '/app/settings/storage', label: 'storage' }}>
        <div className="space-y-4">
          <Stats items={[
            { label: 'Total', value: formatBytes(used) },
            { label: 'Files', value: String(totalCount) },
            { label: 'Average', value: totalCount ? formatBytes(Math.round(used / totalCount)) : '—' },
            { label: 'Largest kind', value: summary.slice().sort((a, b) => b.bytes - a.bytes)[0]?.kind ?? '—' },
          ]} />
          <Panel title="Breakdown">
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {summary.map((item) => (
                <li key={item.kind} className="flex justify-between py-2">
                  <span className="capitalize">{item.kind}</span>
                  <span className="tabular-nums text-[var(--text-secondary)]">{formatBytes(item.bytes)}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Note>{slug === 'overview' ? 'Server-side accounting of every file this account owns.' : 'Data usage counts what this account stored, not what it downloaded.'}</Note>
        </div>
      </Page>
    )
  }

  if (slug === 'large-files') {
    const largest = library.slice().sort((a, b) => b.size - a.size).slice(0, 20)
    return (
      <Page title={title} description="Top 20 by size" back={{ href: '/app/settings/storage', label: 'storage' }}>
        {largest.length === 0 ? (
          <EmptyState title="No files" description="Uploads show up here with their real sizes." />
        ) : (
          <Panel title="Largest files">
            <ul className="divide-y divide-[var(--divider)] text-[13px]">
              {largest.map((file) => (
                <li key={file.id} className="flex items-center gap-2 py-2">
                  <a className="min-w-0 flex-1 truncate text-[var(--primary)]" href={file.url}>{file.name}</a>
                  <span className="tabular-nums text-[11.5px] text-[var(--muted)]">{formatBytes(file.size)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </Page>
    )
  }

  return (
    <Page title={title} description="Delete files you no longer need" back={{ href: '/app/settings/storage', label: 'storage' }}>
      {library.length === 0 ? (
        <EmptyState title="Nothing stored" description="Files you upload appear here." />
      ) : (
        <Panel title={`${library.length} file${library.length === 1 ? '' : 's'} · ${formatBytes(used)}`}>
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {library.map((file) => (
              <li key={file.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <a className="block truncate text-[var(--primary)]" href={file.url}>{file.name}</a>
                  <span className="text-[11.5px] text-[var(--muted)]">{formatBytes(file.size)} · {formatDateTime(file.createdAt)}</span>
                </div>
                <MediaDeleteButton mediaId={file.id} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
