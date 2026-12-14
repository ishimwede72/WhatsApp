'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import * as React from 'react'
import {
  Bookmark,
  Contact,
  HelpCircle,
  LogOut,
  MessageSquareText,
  Moon,
  Phone,
  Radio,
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

// Same order as WhatsApp Web's rail: Chats · Status · Channels · Communities · Calls · Contacts.
const PRIMARY = [
  { href: '/app/chats', label: 'Chats', icon: MessageSquareText },
  { href: '/app/updates', label: 'Status', icon: Radio },
  { href: '/app/channels', label: 'Channels', icon: Bookmark },
  { href: '/app/communities', label: 'Communities', icon: UsersRound },
  { href: '/app/calls', label: 'Calls', icon: Phone },
  { href: '/app/contacts', label: 'Contacts', icon: Contact },
]

const SECONDARY = [
  { href: '/app/notifications', label: 'Notifications', icon: Search },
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
      className="flex h-full w-[64px] shrink-0 flex-col items-center bg-[var(--surface)] py-0"
    >
      <div className="flex w-full items-center justify-center py-[14px]">
        <Link href="/app/chats" aria-label="Chats" className="block">
          <Logo size={32} />
        </Link>
      </div>

      <div className="flex flex-1 flex-col items-center gap-[8px] overflow-y-auto no-scrollbar pt-1">
        {PRIMARY.map(({ href, label, icon: Icon }) => (
          <RailLink key={href} href={href} label={label} active={isActive(href)}>
            <Icon className="h-[22px] w-[22px]" aria-hidden />
            {href === '/app/chats' && unread > 0 ? (
              <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--unread)] px-1 text-[10.5px] font-bold text-white">
                {unread > 99 ? '99+' : unread}
              </span>
            ) : null}
          </RailLink>
        ))}
        <div className="my-[2px] h-px w-8 bg-[var(--divider)] dark:bg-[#222d34]" aria-hidden />
        {SECONDARY.map(({ href, label, icon: Icon }) => (
          <RailLink key={href} href={href} label={label} active={isActive(href)}>
            <Icon className="h-[20px] w-[20px]" aria-hidden />
          </RailLink>
        ))}
      </div>

      <div className="flex flex-col items-center gap-[6px] pb-3 pt-1">
        {!connected ? (
          <span title="Reconnecting to live updates" className="mb-1 text-[var(--warning)]" aria-label="Disconnected">
            <WifiOff className="h-4 w-4" />
          </span>
        ) : null}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="grid h-10 w-10 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] dark:hover:bg-[#202c33]"
        >
          {theme === 'dark' ? <Sun className="h-[20px] w-[20px]" /> : <Moon className="h-[20px] w-[20px]" />}
        </button>
        <Link
          href="/app/settings"
          aria-label="Settings"
          className={cn(
            'grid h-10 w-10 place-items-center rounded-full hover:bg-[var(--divider)] dark:hover:bg-[#202c33]',
            isActive('/app/settings') ? 'bg-[var(--divider)] text-[var(--text)] dark:bg-[#202c33]' : 'text-[var(--text-secondary)]',
          )}
        >
          <Settings className="h-[20px] w-[20px]" />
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
            <span className="mt-[6px] block cursor-pointer rounded-full">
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
        'relative grid h-10 w-10 place-items-center rounded-full transition-colors',
        active
          ? 'bg-[#e9edef] text-[#111b21] dark:bg-[#374248] dark:text-[#e9edef]'
          : 'text-[#54656f] hover:bg-[var(--bg)] dark:text-[#aebac1] dark:hover:bg-[#202c33]',
      )}
    >
      {children}
    </Link>
  )
}

export function MobileNav({ unread }: { unread: number }) {
  const pathname = usePathname()
  const items = [
    { href: '/app/chats', label: 'Chats', icon: MessageSquareText, badge: unread },
    { href: '/app/updates', label: 'Updates', icon: Radio },
    { href: '/app/communities', label: 'Communities', icon: UsersRound },
    { href: '/app/calls', label: 'Calls', icon: Phone },
    { href: '/app/settings', label: 'Settings', icon: Settings },
  ]
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.map(({ href, label, icon: Icon, badge }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-1 pb-1.5 pt-2 text-[11px] font-medium',
              active ? 'text-[var(--text)]' : 'text-[var(--text-secondary)]',
            )}
          >
            <span
              className={cn(
                'grid h-8 w-16 place-items-center rounded-full transition-colors',
                active ? 'bg-[var(--primary-soft)] text-[var(--primary)] dark:bg-[#103529] dark:text-[#00a884]' : '',
              )}
            >
              <Icon className="h-[21px] w-[21px]" aria-hidden />
            </span>
            {label}
            {badge ? (
              <span className="absolute right-[calc(50%-26px)] top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--unread)] px-1 text-[10px] font-bold text-white">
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
