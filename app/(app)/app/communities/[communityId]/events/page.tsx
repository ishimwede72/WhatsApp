import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Events' }
export const dynamic = 'force-dynamic'

export default async function CommunityEventsPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="events" title="Events" description="Upcoming and past events" />
}
