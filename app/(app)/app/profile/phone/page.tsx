import { ProfilePhoneEmailSection } from '@/components/settings/profile-sections'

export const metadata = { title: 'Phone number' }
export const dynamic = 'force-dynamic'

export default async function ProfilePhonenumberPage() {
  return <ProfilePhoneEmailSection mode="phone" />
}
