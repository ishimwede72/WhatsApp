import { VerifyChannelForm } from '@/components/auth/verify-channel-form'

export const metadata = { title: 'Verify email' }

export default function VerifyEmailPage() {
  return <VerifyChannelForm channel="email" />
}
