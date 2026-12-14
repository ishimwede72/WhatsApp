'use client'
import * as React from 'react'
import { usePathname } from 'next/navigation'
import { useSession, type SessionUser } from '@/stores/session'
import { MobileNav, NavigationRail } from './navigation'
import { setupSocketSync } from '@/lib/realtime/client-sync'
import { OfflineBanner } from '@/components/ui'

export function AppShell({
  user,
  unread,
  children,
}: {
  user: SessionUser
  unread: number
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const setUser = useSession((s) => s.setUser)
  const connected = useSession((s) => s.connected)
  const setConnected = useSession((s) => s.setConnected)
  const [offline, setOffline] = React.useState(false)

  React.useEffect(() => {
    setUser(user)
  }, [user, setUser])

  React.useEffect(() => {
    setupSocketSync()
  }, [])

  React.useEffect(() => {
    const on = () => setOffline(false)
    const off = () => {
      setOffline(true)
      setConnected(false)
    }
    setOffline(!navigator.onLine)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [setConnected])

  const inConversation = pathname.startsWith('/app/chat/')
  const inFullBleed =
    pathname.startsWith('/app/media/viewer/') || pathname.startsWith('/app/status/') || pathname.startsWith('/app/calls/') && pathname.split('/').length > 4

  if (inFullBleed) {
    return <div className="min-h-dvh bg-[var(--bg)]">{children}</div>
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#d1d7db] dark:bg-[#0c1317]">
      {/* WhatsApp Web's signature top strip above the app card */}
      <div className="h-[38px] shrink-0 bg-[#00a884] dark:bg-[#111b21]" aria-hidden />
      {offline ? <OfflineBanner /> : !connected ? <ReconnectBar /> : null}
      <div className="flex min-h-0 flex-1">
        <div className="hidden md:block">
          <NavigationRail unread={unread} />
        </div>
        <div className={`min-w-0 flex-1 ${inConversation ? '' : 'pb-14 md:pb-0'}`}>{children}</div>
      </div>
      <MobileNav unread={unread} />
    </div>
  )
}
function ReconnectBar() {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-[var(--primary-soft)] px-3 py-1 text-[11.5px] font-medium text-[var(--primary)]"
    >
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--primary)]" aria-hidden />
      Reconnecting to live updates…
    </div>
  )
}
