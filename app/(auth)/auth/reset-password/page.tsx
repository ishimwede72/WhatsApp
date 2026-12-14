import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata = { title: 'Choose a new password' }

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ identifier?: string }> }) {
  const { identifier } = await searchParams
  return <ResetPasswordForm initialIdentifier={identifier ?? ''} />
}
