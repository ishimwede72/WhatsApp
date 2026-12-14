import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Members' }
export const dynamic = 'force-dynamic'

export default async function CommunityMembersPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="members" title="Members" description="Everyone in this community" />
}
