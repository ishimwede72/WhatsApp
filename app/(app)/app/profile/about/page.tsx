import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'About' }
export const dynamic = 'force-dynamic'

export default function ProfileAboutPage() {
  return <ProfileSectionPage section="about" title="About" description="A short line people see" />
}
