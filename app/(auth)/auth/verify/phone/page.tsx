import { VerifyChannelForm } from '@/components/auth/verify-channel-form'

export const metadata = { title: 'Verify phone' }

export default function VerifyPhonePage() {
  return <VerifyChannelForm channel="phone" />
}
