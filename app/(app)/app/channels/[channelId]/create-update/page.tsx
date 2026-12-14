import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'Create update' }
export const dynamic = 'force-dynamic'

export default async function ChannelCreateUpdatePage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="create-update" title="Create update" description="Publish to followers" />
}
