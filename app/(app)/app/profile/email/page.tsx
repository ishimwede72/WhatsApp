import { ProfilePhoneEmailSection } from '@/components/settings/profile-sections'

export const metadata = { title: 'Email address' }
export const dynamic = 'force-dynamic'

export default async function ProfileEmailaddressPage() {
  return <ProfilePhoneEmailSection mode="email" />
}
