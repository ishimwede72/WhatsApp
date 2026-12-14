import { requireUser } from '@/lib/auth/session'
import { listBlocked } from '@/lib/services/contacts'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { UnblockButton } from '@/components/contacts/unblock-button'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Blocked contacts' }
export const dynamic = 'force-dynamic'

export default async function BlockedContactsPage() {
  const auth = await requireUser('/app/contacts/blocked')
  const blocked = await listBlocked(auth.userId)
  return (
    <Page title="Blocked" description={`${blocked.length} blocked`} back={{ href: '/app/contacts', label: 'contacts' }}>
      <div className="space-y-4">
        {blocked.length === 0 ? (
          <EmptyState title="Nobody is blocked" description="Blocked people cannot message you, call you or see your status." />
        ) : (
          <Panel title="Blocked people">
            <ul className="divide-y divide-[var(--divider)]">
              {blocked.map((person) => (
                <li key={person.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={person.name} src={person.avatarUrl} size="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{person.name}</p>
                    <p className="text-[11.5px] text-[var(--muted)]">blocked {formatDateTime(person.blockedAt)}</p>
                  </div>
                  <UnblockButton userId={person.userId} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Note>Blocking is enforced on the server for messages, calls and status visibility.</Note>
      </div>
    </Page>
  )
}
