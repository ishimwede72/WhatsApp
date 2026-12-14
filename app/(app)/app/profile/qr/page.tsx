import { ProfileSectionPage } from '@/components/settings/profile-sections'

export const metadata = { title: 'Your QR code' }
export const dynamic = 'force-dynamic'

export default function ProfileQrPage() {
  return <ProfileSectionPage section="qr" title="Your QR code" description="Share your contact card" />
}
