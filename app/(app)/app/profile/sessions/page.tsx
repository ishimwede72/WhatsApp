import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Sessions' }
export const dynamic = 'force-dynamic'

export default function ProfileSessionsPage() {
  return <ProfileSectionPage section="sessions" title="Sessions" description="Active sessions and recent activity" />
}
