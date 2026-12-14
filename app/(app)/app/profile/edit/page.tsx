import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Edit profile' }
export const dynamic = 'force-dynamic'

export default function ProfileEditPage() {
  return <ProfileSectionPage section="edit" title="Edit profile" description="Name and about text" />
}
