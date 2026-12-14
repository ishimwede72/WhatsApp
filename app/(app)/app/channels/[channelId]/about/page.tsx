import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'About this channel' }
export const dynamic = 'force-dynamic'

export default async function ChannelAboutPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="about" title="About this channel" description="What this channel covers" />
}
