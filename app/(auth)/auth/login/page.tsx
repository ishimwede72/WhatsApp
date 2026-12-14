import { LoginForm } from '@/components/auth/login-form'

export const metadata = { title: 'Sign in' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expired?: string }>
}) {
  const { next, expired } = await searchParams
  return <LoginForm nextPath={next && next.startsWith('/') ? next : '/app/chats'} expired={Boolean(expired)} />
}
