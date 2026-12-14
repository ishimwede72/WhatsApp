import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Admins' }
export const dynamic = 'force-dynamic'

export default async function CommunityAdminsPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="admins" title="Admins" description="People who can manage this community" />
}
