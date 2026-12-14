import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'

/**
 * The public entry point is WhatsApp Web's "Scan to log in" screen. Signed-out visitors land
 * there directly; signed-in visitors continue to their chats.
 */
export default async function RootPage() {
  const session = await getSession()
  redirect(session ? '/app/chats' : '/auth/device-link')
}
