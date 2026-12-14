import Link from 'next/link'
import { BellOff } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listNotifications } from '@/lib/services/settings'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge, EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'
import { NotificationRowActions } from '@/components/social/notification-row-actions'
import { MarkAllReadButton } from '@/components/social/mark-all-read-button'

export const metadata = { title: 'Notifications' }
export const dynamic = 'force-dynamic'

export default async function NotificationsPage() {
  const auth = await requireUser('/app/notifications')
  const { items, unread } = await listNotifications(auth.userId, 50)
  return (
    <Page
      title="Notifications"
      description={unread ? `${unread} unread` : 'You are all caught up'}
      action={unread ? <MarkAllReadButton /> : undefined}
    >
      {items.length === 0 ? (
        <EmptyState icon={<BellOff className="h-6 w-6" aria-hidden />} title="No notifications" description="Mentions, reactions, calls and group invites land here." />
      ) : (
        <Panel>
          <ul className="divide-y divide-[var(--divider)]">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium">{item.title}</p>
                  {item.body ? <p className="text-[12.5px] text-[var(--text-secondary)]">{item.body}</p> : null}
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">{formatDateTime(item.createdAt)}{item.read ? '' : ' · unread'}</p>
                  {typeof item.data?.href === 'string' ? (
                    <Link className="text-[12px] font-medium text-[var(--primary)]" href={item.data.href}>Open</Link>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.read ? <Badge tone="neutral">read</Badge> : <Badge tone="info">new</Badge>}
                  <NotificationRowActions notificationId={item.id} read={item.read} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="mt-3"><Note>Notifications are delivered live over the websocket; the list is the persisted record.</Note></div>
    </Page>
  )
}
