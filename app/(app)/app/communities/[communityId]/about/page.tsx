import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'About' }
export const dynamic = 'force-dynamic'

export default async function CommunityAboutPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="about" title="About" description="What this community is for" />
}
