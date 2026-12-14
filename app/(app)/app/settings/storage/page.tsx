import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { storageSummary } from '@/lib/services/media'
import { getPreferences } from '@/lib/services/settings'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { formatBytes } from '@/lib/utils/format'
import { MediaAutodownloadForm } from '@/components/settings/media-autodownload-form'

export const metadata = { title: 'Storage' }
export const dynamic = 'force-dynamic'

const QUOTA = 2 * 1024 * 1024 * 1024

export default async function StorageSettingsPage() {
  const auth = await requireUser('/app/settings/storage')
  const [summary, preferences] = await Promise.all([storageSummary(auth.userId), getPreferences(auth.userId)])
  const used = summary.reduce((sum, item) => sum + item.bytes, 0)
  return (
    <Page title="Storage" description="What this account keeps on the server" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Stats items={[
          { label: 'Used', value: formatBytes(used), hint: `of ${formatBytes(QUOTA)} quota` },
          { label: 'Files', value: String(summary.reduce((sum, item) => sum + item.count, 0)) },
          { label: 'Kinds', value: String(summary.length) },
          { label: 'Remaining', value: formatBytes(Math.max(0, QUOTA - used)) },
        ]} />
        <Panel title="By kind">
          <ul className="divide-y divide-[var(--divider)] text-[13px]">
            {summary.map((item) => (
              <li key={item.kind} className="flex items-center justify-between py-2">
                <span className="capitalize">{item.kind}</span>
                <span className="tabular-nums text-[var(--text-secondary)]">{item.count} file{item.count === 1 ? '' : 's'} · {formatBytes(item.bytes)}</span>
              </li>
            ))}
            {summary.length === 0 ? <li className="py-2 text-[var(--text-secondary)]">No media uploaded yet.</li> : null}
          </ul>
        </Panel>
        <MediaAutodownloadForm initial={preferences.mediaAutodownload} />
        <Panel title="Detail pages">
          <ul className="grid gap-1.5 text-[13px]">
            <li><Link className="text-[var(--primary)]" href="/app/settings/storage/overview">Overview</Link></li>
            <li><Link className="text-[var(--primary)]" href="/app/settings/storage/manage">Manage media</Link></li>
            <li><Link className="text-[var(--primary)]" href="/app/settings/storage/large-files">Largest files</Link></li>
            <li><Link className="text-[var(--primary)]" href="/app/settings/storage/data-usage">Data usage</Link></li>
          </ul>
        </Panel>
        <Note>The quota is enforced server-side on upload (2 GB per account).</Note>
      </div>
    </Page>
  )
}
