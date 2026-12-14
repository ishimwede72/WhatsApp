import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'

export const metadata = { title: 'Sign in or create an account' }

export default async function AuthEntry() {
  const session = await getSession()
  redirect(session ? '/app/chats' : '/auth/device-link')
}
