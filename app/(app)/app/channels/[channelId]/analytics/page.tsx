import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'Channel analytics' }
export const dynamic = 'force-dynamic'

export default async function ChannelAnalyticsPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="analytics" title="Channel analytics" description="Follower growth and reactions" />
}
