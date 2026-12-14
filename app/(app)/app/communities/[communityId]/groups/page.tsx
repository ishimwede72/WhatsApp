import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Groups' }
export const dynamic = 'force-dynamic'

export default async function CommunityGroupsPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="groups" title="Groups" description="Groups linked to this community" />
}
