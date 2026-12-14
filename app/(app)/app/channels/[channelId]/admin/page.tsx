import { ChannelSectionPage } from '@/components/social/channel-sections'

export const metadata = { title: 'Channel admin' }
export const dynamic = 'force-dynamic'

export default async function ChannelAdminPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  return <ChannelSectionPage channelId={channelId} section="admin" title="Channel admin" description="Management tools for the owner" />
}
