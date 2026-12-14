'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import * as React from 'react'
import {
  Bell,
  Bookmark,
  Contact2,
  HelpCircle,
  LogOut,
  MessageCircle,
  Megaphone,
  Moon,
  Phone,
  Search,
  Settings,
  Sun,
  UsersRound,
  User,
  WifiOff,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { Logo } from '@/components/brand/logo'
import { Avatar, Badge, DropdownMenu } from '@/components/ui'
import { useSession } from '@/stores/session'
import { api } from '@/lib/api/client'
import { disconnectSocket } from '@/lib/socket-client'
import { getSocket } from '@/lib/socket-client'

const PRIMARY = [
  { href: '/app/chats', label: 'Chats', icon: MessageCircle },
  { href: '/app/updates', label: 'Updates', icon: Megaphone },
  { href: '/app/communities', label: 'Communities', icon: UsersRound },
  { href: '/app/channels', label: 'Channels', icon: Bookmark },
  { href: '/app/calls', label: 'Calls', icon: Phone },
  { href: '/app/contacts', label: 'Contacts', icon: Contact2 },
]

const SECONDARY = [
  { href: '/app/notifications', label: 'Notifications', icon: Bell },
  { href: '/app/search', label: 'Search', icon: Search },
  { href: '/app/media', label: 'Media', icon: User },
  { href: '/app/help', label: 'Help', icon: HelpCircle },
]

export function NavigationRail({ unread }: { unread: number }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, theme, setTheme, connected } = useSession()
  const [presenceOnline, setPresenceOnline] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    getSocket()
      .then((socket) => {
        if (cancelled) return
        setPresenceOnline(socket.connected)
        socket.on('connect', () => setPresenceOnline(true))
        socket.on('disconnect', () => setPresenceOnline(false))
      })
      .catch(() => setPresenceOnline(false))
    return () => {
      cancelled = true
    }
  }, [])

  async function signOut() {
    try {
      await api.post('/api/auth/logout')
    } finally {
      disconnectSocket()
      router.replace('/auth/login')
      router.refresh()
    }
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <nav
      aria-label="Primary"
      className="flex h-full w-[72px] shrink-0 flex-col items-center gap-1 border-r border-[var(--border)] bg-[var(--sidebar)] py-3"
    >
      <Link href="/app/chats" aria-label="Messenger home" className="mb-2">
        <Logo size={34} />
      </Link>

      <div className="flex flex-1 flex-col items-center gap-0.5 overflow-y-auto no-scrollbar">
        {PRIMARY.map(({ href, label, icon: Icon }) => (
          <RailLink key={href} href={href} label={label} active={isActive(href)}>
            <Icon className="h-[21px] w-[21px]" aria-hidden />
            {href === '/app/chats' && unread > 0 ? (
              <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold text-[var(--primary-contrast)]">
                {unread > 99 ? '99+' : unread}
              </span>
            ) : null}
          </RailLink>
        ))}
        <div className="my-1.5 h-px w-7 bg-[var(--divider)]" aria-hidden />
        {SECONDARY.map(({ href, label, icon: Icon }) => (
          <RailLink key={href} href={href} label={label} active={isActive(href)}>
            <Icon className="h-[19px] w-[19px]" aria-hidden />
          </RailLink>
        ))}
      </div>

      <div className="flex flex-col items-center gap-1 pt-1">
        {!connected ? (
          <span title="Reconnecting to live updates" className="mb-1 text-[var(--warning)]" aria-label="Disconnected">
            <WifiOff className="h-4 w-4" />
          </span>
        ) : null}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="grid h-9 w-9 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)]"
        >
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
        <Link
          href="/app/settings"
          aria-label="Settings"
          className={cn(
            'grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--divider)]',
            isActive('/app/settings') ? 'bg-[var(--primary-soft)] text-[var(--primary)]' : 'text-[var(--text-secondary)]',
          )}
        >
          <Settings className="h-[19px] w-[19px]" />
        </Link>
        <DropdownMenu
          label="Your profile"
          align="start"
          items={[
            { label: 'Profile', icon: <User className="h-4 w-4" />, onSelect: () => router.push('/app/profile') },
            { label: 'Settings', icon: <Settings className="h-4 w-4" />, onSelect: () => router.push('/app/settings') },
            { label: 'Help', icon: <HelpCircle className="h-4 w-4" />, onSelect: () => router.push('/app/help') },
            { label: '', separator: true },
            { label: 'Sign out', icon: <LogOut className="h-4 w-4" />, danger: true, onSelect: signOut },
          ]}
          trigger={
            <span className="mt-1 block cursor-pointer rounded-full">
              <Avatar name={user?.name ?? 'You'} src={user?.avatarUrl} size="sm" presence={presenceOnline ? 'online' : 'offline'} />
            </span>
          }
        />
      </div>
    </nav>
  )
}

function RailLink({
  href,
  label,
  active,
  children,
}: {
  href: string
  label: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      title={label}
      className={cn(
        'relative grid h-11 w-11 place-items-center rounded-[var(--radius-md)] transition-colors',
        active
          ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--divider)] hover:text-[var(--text)]',
      )}
    >
      {children}
    </Link>
  )
}

export function MobileNav({ unread }: { unread: number }) {
  const pathname = usePathname()
  const items = [
    { href: '/app/chats', label: 'Chats', icon: MessageCircle, badge: unread },
    { href: '/app/updates', label: 'Updates', icon: Megaphone },
    { href: '/app/communities', label: 'Communities', icon: UsersRound },
    { href: '/app/calls', label: 'Calls', icon: Phone },
    { href: '/app/settings', label: 'Settings', icon: Settings },
  ]
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-[var(--border)] bg-[var(--sidebar)] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.map(({ href, label, icon: Icon, badge }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] font-medium',
              active ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)]',
            )}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
            {badge ? (
              <span className="absolute right-1/4 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--primary)] px-1 text-[9px] font-bold text-[var(--primary-contrast)]">
                {badge > 99 ? '99+' : badge}
              </span>
            ) : null}
          </Link>
        )
      })}
    </nav>
  )
}

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null
  return <Badge tone="primary">{count > 99 ? '99+' : count}</Badge>
}
