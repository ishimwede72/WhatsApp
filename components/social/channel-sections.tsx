import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import {
  channelAnalytics,
  channelMedia,
  channelPolls,
  getChannel,
  listFollowers,
  listUpdates,
} from '@/lib/services/channels'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'
import { ChannelMuteToggle } from './channel-mute-toggle'
import { ChannelEditForm } from './channel-edit-form'
import { ChannelPostForm } from './channel-post-form'
import { formatDateTime } from '@/lib/utils/time'

export type ChannelSection =
  | 'about'
  | 'followers'
  | 'admin'
  | 'analytics'
  | 'edit'
  | 'create-update'
  | 'notifications'
  | 'media'
  | 'polls'

export async function ChannelSectionPage({
  channelId,
  section,
  title,
  description,
}: {
  channelId: string
  section: ChannelSection
  title: string
  description: string
}) {
  const auth = await requireUser(`/app/channels/${channelId}/${section}`)
  const channel = await getChannel(channelId, auth.userId).catch(() => null)
  if (!channel) notFound()
  const back = { href: `/app/channels/${channelId}`, label: channel.name }

  if (section === 'about') {
    const updates = await listUpdates(channelId, auth.userId)
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <Panel title="Description">
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{channel.description ?? 'This channel has no description yet.'}</p>
          </Panel>
          <Stats items={[
            { label: 'Followers', value: String(channel.followerCount) },
            { label: 'Updates', value: String(updates.length) },
            { label: 'Category', value: channel.category },
            { label: 'Verified', value: channel.isVerified ? 'yes' : 'no' },
          ]} />
          <Panel title="Details">
            <dl className="grid gap-2 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Handle</dt><dd>@{channel.handle}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Owner</dt><dd>{channel.isOwner ? 'You' : 'Someone else'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Last update</dt><dd>{channel.lastUpdateAt ? formatDateTime(channel.lastUpdateAt) : 'never'}</dd></div>
            </dl>
          </Panel>
        </div>
      </Page>
    )
  }

  if (section === 'followers') {
    const result = await listFollowers(channelId, auth.userId)
    return (
      <Page title={title} description={`${channel.followerCount} total`} back={back}>
        {!result.isOwner ? (
          <Note tone="warn">Follower identities are only visible to the channel owner. You can see the total count, not the list.</Note>
        ) : result.followers.length === 0 ? (
          <EmptyState title="No followers yet" description="Share your channel to get the first ones." />
        ) : (
          <Panel title="Followers">
            <ul className="divide-y divide-[var(--divider)]">
              {result.followers.map((follower) => (
                <li key={follower.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={follower.name} src={follower.avatarUrl} size="xs" />
                  <Link href={`/app/contact/${follower.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{follower.name}</Link>
                  <span className="text-[11px] text-[var(--muted)]">{formatDateTime(follower.since)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </Page>
    )
  }

  if (section === 'analytics') {
    const analytics = await channelAnalytics(channelId, auth.userId).catch(() => null)
    if (!analytics) {
      return (
        <Page title={title} description="Owners only" back={back}>
          <Note tone="warn">Only the channel owner can see analytics. You can still browse updates and followers count.</Note>
        </Page>
      )
    }
    const peak = Math.max(1, ...analytics.growth.map((g) => g.count))
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <Stats items={[
            { label: 'Followers', value: String(analytics.followers) },
            { label: 'Updates', value: String(analytics.updates) },
            { label: 'Reaction types', value: String(analytics.reactions.length) },
            { label: 'Days tracked', value: String(analytics.growth.length) },
          ]} />
          <Panel title="Follower growth">
            {analytics.growth.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">Not enough history yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {analytics.growth.map((point) => (
                  <li key={point.day} className="flex items-center gap-2 text-[11.5px]">
                    <span className="w-24 shrink-0 tabular-nums text-[var(--muted)]">{point.day}</span>
                    <span className="h-2 rounded-full bg-[var(--primary)]" style={{ width: `${(point.count / peak) * 100}%` }} aria-hidden />
                    <span className="tabular-nums">{point.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Reactions">
            {analytics.reactions.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">No reactions yet.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {analytics.reactions.map((r) => (
                  <li key={r.emoji} className="rounded-full bg-[var(--divider)] px-2.5 py-1 text-[12.5px]">{r.emoji} <span className="tabular-nums">{r.count}</span></li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </Page>
    )
  }

  if (section === 'admin') {
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <Panel title="What the owner can do">
            <ul className="list-disc space-y-1.5 pl-5 text-[13px] text-[var(--text-secondary)]">
              <li>Publish text, media and poll updates</li>
              <li>Edit the channel profile and category</li>
              <li>See follower identities and growth</li>
              <li>Mute notifications for this channel (per follower)</li>
            </ul>
          </Panel>
          <Panel title="Shortcuts">
            <ul className="grid gap-1.5 text-[13px]">
              <li><Link className="text-[var(--primary)]" href={`/app/channels/${channelId}/create-update`}>Create an update</Link></li>
              <li><Link className="text-[var(--primary)]" href={`/app/channels/${channelId}/edit`}>Edit profile</Link></li>
              <li><Link className="text-[var(--primary)]" href={`/app/channels/${channelId}/analytics`}>Open analytics</Link></li>
            </ul>
          </Panel>
        </div>
      </Page>
    )
  }

  if (section === 'edit') {
    return (
      <Page title={title} description={description} back={back}>
        <ChannelEditForm
          channelId={channelId}
          initial={{ name: channel.name, description: channel.description ?? '', category: channel.category }}
          isOwner={channel.isOwner}
        />
      </Page>
    )
  }

  if (section === 'create-update') {
    return (
      <Page title={title} description={description} back={back}>
        <ChannelPostForm channelId={channelId} isOwner={channel.isOwner} />
      </Page>
    )
  }

  if (section === 'notifications') {
    return (
      <Page title={title} description={description} back={back}>
        <div className="space-y-4">
          <ChannelMuteToggle channelId={channelId} muted={channel.muted} following={channel.isFollowing} />
          <Note>Channel notifications respect the global notification preferences in Settings.</Note>
        </div>
      </Page>
    )
  }

  if (section === 'media') {
    const media = await channelMedia(channelId, auth.userId)
    return (
      <Page title={title} description={description} back={back}>
        {media.length === 0 ? (
          <EmptyState title="No media yet" description="Images and videos posted to this channel are collected here." />
        ) : (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {media.map((item) => (
              <a key={item.updateId} href={item.url} className="aspect-square overflow-hidden rounded-[var(--radius-sm)] bg-[var(--divider)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
              </a>
            ))}
          </div>
        )}
      </Page>
    )
  }

  const polls = await channelPolls(channelId, auth.userId)
  return (
    <Page title={title} description={description} back={back}>
      {polls.length === 0 ? (
        <EmptyState title="No polls yet" description="Polls posted to this channel appear here." />
      ) : (
        <Panel title={`${polls.length} poll${polls.length === 1 ? '' : 's'}`}>
          <ul className="divide-y divide-[var(--divider)]">
            {polls.map((poll) => (
              <li key={poll.updateId} className="py-2.5">
                <p className="text-[13.5px] font-medium">{poll.question}</p>
                <p className="text-[12px] text-[var(--text-secondary)]">{poll.options.length} options · {formatDateTime(poll.createdAt)}</p>
                <Link className="text-[12px] font-semibold text-[var(--primary)]" href={`/app/channels/${channelId}`}>Vote in the feed</Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="mt-3"><Badge tone="neutral">polls are public to followers</Badge></div>
    </Page>
  )
}
