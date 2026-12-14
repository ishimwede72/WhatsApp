import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Profile photo' }
export const dynamic = 'force-dynamic'

export default function ProfilePhotoPage() {
  return <ProfileSectionPage section="photo" title="Profile photo" description="Shown next to your messages" />
}
