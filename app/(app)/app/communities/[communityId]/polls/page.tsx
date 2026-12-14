import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Polls' }
export const dynamic = 'force-dynamic'

export default async function CommunityPollsPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="polls" title="Polls" description="Community-wide questions" />
}
