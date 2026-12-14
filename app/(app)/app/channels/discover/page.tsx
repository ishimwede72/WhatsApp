import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { discoverChannels } from '@/lib/services/channels'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'

export const metadata = { title: 'Discover channels' }
export const dynamic = 'force-dynamic'

export default async function DiscoverChannelsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const { q, category } = await searchParams
  const auth = await requireUser('/app/channels/discover')
  const channels = await discoverChannels(auth.userId, { q, category, limit: 40 })
  return (
    <Page title="Discover channels" description={`${channels.length} public channels`} back={{ href: '/app/channels', label: 'channels' }}>
      <div className="space-y-4">
        <form action="/app/channels/discover" className="flex gap-2">
          <input name="q" defaultValue={q ?? ''} placeholder="Search channels" aria-label="Search channels" className="w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13.5px]" />
          <button type="submit" className="rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2 text-[13px] font-semibold text-[var(--primary-contrast)]">Search</button>
        </form>
        {channels.length === 0 ? (
          <EmptyState title="No channels match" description="Try a different word, or create the channel yourself." action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/channels/create">Create a channel</Link>} />
        ) : (
          <Panel title="Results">
            <ul className="divide-y divide-[var(--divider)]">
              {channels.map((channel) => (
                <li key={channel.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={channel.name} src={channel.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/channels/${channel.id}`} className="block truncate text-[13.5px] font-medium">{channel.name}</Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">@{channel.handle}</p>
                  </div>
                  <Badge tone="neutral">{channel.category}</Badge>
                  <span className="shrink-0 text-[11px] text-[var(--muted)]">{channel.followerCount}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Note>Discovery only lists public channels. Private channels are joined by invite link.</Note>
      </div>
    </Page>
  )
}
