import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'Followers' }
export const dynamic = 'force-dynamic'

export default async function ChannelFollowersPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="followers" title="Followers" description="People following this channel" />
}
