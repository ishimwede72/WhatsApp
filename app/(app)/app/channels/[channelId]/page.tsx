import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getChannel, listUpdates } from '@/lib/services/channels'
import { Page, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'
import { ChannelUpdateCard } from '@/components/social/channel-update-card'
import { relativeTime } from '@/lib/utils/time'

export const metadata = { title: 'Channel' }
export const dynamic = 'force-dynamic'

export default async function ChannelPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  const auth = await requireUser(`/app/channels/${channelId}`)
  const channel = await getChannel(channelId, auth.userId).catch(() => null)
  if (!channel) notFound()
  const updates = await listUpdates(channelId, auth.userId)
  return (
    <Page
      title={channel.name}
      description={`@${channel.handle} · ${channel.followerCount} follower${channel.followerCount === 1 ? '' : 's'}`}
      back={{ href: '/app/channels', label: 'channels' }}
      action={channel.isOwner ? <Link className="text-[12.5px] font-semibold text-[var(--primary)]" href={`/app/channels/${channelId}/create-update`}>Post</Link> : null}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <Avatar name={channel.name} src={channel.avatarUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[15px] font-semibold">{channel.name}{channel.isVerified ? <Badge tone="info">verified</Badge> : null}</p>
            <p className="text-[12.5px] text-[var(--text-secondary)]">{channel.description ?? 'No description'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[12.5px]">
          <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/about`}>About</Link>
          <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/media`}>Media</Link>
          <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/polls`}>Polls</Link>
          <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/followers`}>Followers</Link>
          {channel.isOwner ? (
            <>
              <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/admin`}>Admin</Link>
              <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/analytics`}>Analytics</Link>
              <Link className="rounded-full border border-[var(--border)] px-3 py-1.5 font-medium" href={`/app/channels/${channelId}/edit`}>Edit</Link>
            </>
          ) : null}
        </div>
        {updates.length === 0 ? (
          <EmptyState title="No updates yet" description="Updates from this channel will appear here." />
        ) : (
          <ul className="space-y-3">
            {updates.map((update) => (
              <li key={update.id}>
                <ChannelUpdateCard channelId={channelId} update={update} />
              </li>
            ))}
          </ul>
        )}
        <Note>Channel followers cannot post or reply. This is a broadcast surface.</Note>
        <p className="text-[11.5px] text-[var(--muted)]">Last activity {channel.lastUpdateAt ? `${relativeTime(channel.lastUpdateAt)} ago` : '—'}</p>
      </div>
    </Page>
  )
}
