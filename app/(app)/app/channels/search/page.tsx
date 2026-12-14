import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { discoverChannels } from '@/lib/services/channels'
import { Page, Panel } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'

export const metadata = { title: 'Search channels' }
export const dynamic = 'force-dynamic'

export default async function SearchChannelsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const auth = await requireUser('/app/channels/search')
  const channels = q ? await discoverChannels(auth.userId, { q, limit: 40 }) : []
  return (
    <Page title="Search channels" back={{ href: '/app/channels', label: 'channels' }}>
      <div className="space-y-4">
        <form action="/app/channels/search" className="flex gap-2">
          <input name="q" defaultValue={q ?? ''} placeholder="Channel name or @handle" aria-label="Search channels" className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13.5px]" />
          <button type="submit" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Search</button>
        </form>
        {q ? (
          channels.length ? (
            <Panel title={`${channels.length} result${channels.length === 1 ? '' : 's'} for “${q}”`}>
              <ul className="divide-y divide-[var(--divider)]">
                {channels.map((channel) => (
                  <li key={channel.id} className="flex items-center gap-3 py-2.5">
                    <Avatar name={channel.name} src={channel.avatarUrl} size="sm" />
                    <Link href={`/app/channels/${channel.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{channel.name}</Link>
                    <span className="text-[11.5px] text-[var(--muted)]">{channel.followerCount}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : (
            <EmptyState title="No channels found" description={`Nothing matched “${q}”.`} />
          )
        ) : (
          <p className="text-[13px] text-[var(--text-secondary)]">Type a word to search channel names and handles.</p>
        )}
      </div>
    </Page>
  )
}
