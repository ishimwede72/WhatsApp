import Link from 'next/link'
import { requireUser } from '@/lib/auth/session'
import { listFollowing } from '@/lib/services/channels'
import { Page, Rows, Row } from '@/components/layout/page'
import { Avatar, Badge, EmptyState } from '@/components/ui'

export const metadata = { title: 'Channels you follow' }
export const dynamic = 'force-dynamic'

export default async function FollowingChannelsPage() {
  const auth = await requireUser('/app/channels/following')
  const channels = await listFollowing(auth.userId)
  return (
    <Page title="Following" description={`${channels.length} channel${channels.length === 1 ? '' : 's'}`} back={{ href: '/app/channels', label: 'channels' }}>
      {channels.length === 0 ? (
        <EmptyState title="You follow no channels" description="Discover public channels and follow the ones you like." action={<Link className="text-[13px] font-semibold text-[var(--primary)]" href="/app/channels/discover">Discover channels</Link>} />
      ) : (
        <Rows>
          {channels.map((channel) => (
            <Row
              key={channel.id}
              icon={<Avatar name={channel.name} src={channel.avatarUrl} size="xs" />}
              title={channel.name}
              description={`@${channel.handle} · ${channel.followerCount} followers`}
              trailing={channel.unread > 0 ? <Badge tone="primary">{channel.unread} new</Badge> : <Badge tone="neutral">read</Badge>}
              href={`/app/channels/${channel.id}`}
            />
          ))}
        </Rows>
      )}
    </Page>
  )
}
