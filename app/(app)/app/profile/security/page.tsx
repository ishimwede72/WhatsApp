import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Security' }
export const dynamic = 'force-dynamic'

export default function ProfileSecurityPage() {
  return <ProfileSectionPage section="security" title="Security" description="Two-step verification and sessions" />
}
