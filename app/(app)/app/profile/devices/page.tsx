import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Devices' }
export const dynamic = 'force-dynamic'

export default function ProfileDevicesPage() {
  return <ProfileSectionPage section="devices" title="Devices" description="Browsers signed in to this account" />
}
