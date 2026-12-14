import Link from 'next/link'
import { Radio } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { discoverChannels, listFollowing } from '@/lib/services/channels'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Channels' }
export const dynamic = 'force-dynamic'

export default async function ChannelsPage() {
  const auth = await requireUser('/app/channels')
  const [following, discover] = await Promise.all([
    listFollowing(auth.userId),
    discoverChannels(auth.userId, { limit: 8 }),
  ])
  return (
    <Page
      title="Channels"
      description="Broadcasts you follow, one-way"
      action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/channels/create">Create</Link>}
    >
      <div className="space-y-4">
        <Panel title="Following">
          {following.length === 0 ? (
            <EmptyState icon={<Radio className="h-5 w-5" aria-hidden />} title="No channels yet" description="Follow a channel to see its updates in one place." />
          ) : (
            <ul className="divide-y divide-[var(--divider)]">
              {following.map((channel) => (
                <li key={channel.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={channel.name} src={channel.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/channels/${channel.id}`} className="flex items-center gap-1 truncate text-[13.5px] font-medium">
                      {channel.name}
                      {channel.isVerified ? <Badge tone="info">✓</Badge> : null}
                    </Link>
                    <p className="truncate text-[12px] text-[var(--text-secondary)]">@{channel.handle} · {channel.followerCount} followers</p>
                  </div>
                  {channel.unread > 0 ? <Badge tone="primary">{channel.unread}</Badge> : null}
                  <span className="shrink-0 text-[11px] text-[var(--muted)]">{channel.lastUpdateAt ? `${relativeTime(channel.lastUpdateAt)} ago` : 'no updates'}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Discover" description="Public channels ranked by followers">
          <ul className="divide-y divide-[var(--divider)]">
            {discover.map((channel) => (
              <li key={channel.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={channel.name} src={channel.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link href={`/app/channels/${channel.id}`} className="block truncate text-[13.5px] font-medium">{channel.name}</Link>
                  <p className="truncate text-[12px] text-[var(--text-secondary)]">{channel.description ?? `@${channel.handle}`}</p>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--muted)]">{channel.followerCount}</span>
              </li>
            ))}
            {discover.length === 0 ? <li className="py-3 text-[13px] text-[var(--text-secondary)]">No public channels yet.</li> : null}
          </ul>
        </Panel>

        <div className="grid grid-cols-2 gap-2 text-[13px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/channels/following">Following</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/channels/discover">Discover</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/channels/search">Search</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/channels/categories">Categories</Link>
        </div>
        <Note>Only channel owners can post. Followers can react and vote in polls.</Note>
      </div>
    </Page>
  )
}
