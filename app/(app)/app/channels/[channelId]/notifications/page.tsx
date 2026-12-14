import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'Channel notifications' }
export const dynamic = 'force-dynamic'

export default async function ChannelNotificationsPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="notifications" title="Channel notifications" description="Mute or unmute this channel" />
}
