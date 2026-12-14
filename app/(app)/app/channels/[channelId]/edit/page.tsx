import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'Edit channel' }
export const dynamic = 'force-dynamic'

export default async function ChannelEditPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="edit" title="Edit channel" description="Name, description and category" />
}
