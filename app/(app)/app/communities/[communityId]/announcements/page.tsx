import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Announcements' }
export const dynamic = 'force-dynamic'

export default async function CommunityAnnouncementsPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="announcements" title="Announcements" description="Broadcast to every member" />
}
