import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Invite people' }
export const dynamic = 'force-dynamic'

export default async function CommunityInvitePage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="invite" title="Invite people" description="Add members to this community" />
}
