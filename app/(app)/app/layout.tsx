import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getPublicProfile } from '@/lib/services/users'
import { unreadCount } from '@/lib/services/messages'
import { AppShell } from '@/components/layout/app-shell'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireUser('/app/chats')
  if (!auth.user.onboardedAt) redirect('/onboarding/profile')
  const unread = await unreadCount(auth.userId)
  const profile = await getPublicProfile(auth.userId, auth.userId)
  const user = {
    ...auth.user,
    avatarUrl: profile?.avatarUrl ?? null,
    presence: profile?.presence ?? ('offline' as const),
    lastSeenAt: profile?.lastSeenAt ?? null,
  }
  return (
    <AppShell user={user} unread={unread}>
      {children}
    </AppShell>
  )
}
