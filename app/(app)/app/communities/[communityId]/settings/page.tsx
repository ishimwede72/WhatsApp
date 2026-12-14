import { CommunitySectionPage } from '@/components/social/community-sections'

export const metadata = { title: 'Community settings' }
export const dynamic = 'force-dynamic'

export default async function CommunitySettingsPage({ params }: { params: Promise<{ communityId: string }> }) {
  const { communityId } = await params
  return <CommunitySectionPage communityId={communityId} section="settings" title="Community settings" description="Name, description and access" />
}
