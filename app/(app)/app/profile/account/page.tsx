import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Account' }
export const dynamic = 'force-dynamic'

export default function ProfileAccountPage() {
  return <ProfileSectionPage section="account" title="Account" description="Export or delete your account" />
}
