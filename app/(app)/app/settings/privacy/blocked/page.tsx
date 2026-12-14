import { requireUser } from '@/lib/auth/session'
import { listBlocked } from '@/lib/services/contacts'
import { Page, Panel, Note } from '@/components/layout/page'
import { Avatar, EmptyState } from '@/components/ui'
import { UnblockButton } from '@/components/contacts/unblock-button'

export const metadata = { title: 'Blocked contacts' }
export const dynamic = 'force-dynamic'

export default async function PrivacyBlockedPage() {
  const auth = await requireUser('/app/settings/privacy/blocked')
  const blocked = await listBlocked(auth.userId)
  return (
    <Page title="Blocked contacts" description={`${blocked.length} blocked`} back={{ href: '/app/settings/privacy', label: 'privacy' }}>
      <div className="space-y-4">
        {blocked.length === 0 ? (
          <EmptyState title="Nobody blocked" description="Blocked people cannot message, call or see your status." />
        ) : (
          <Panel title="Blocked">
            <ul className="divide-y divide-[var(--divider)]">
              {blocked.map((person) => (
                <li key={person.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={person.name} src={person.avatarUrl} size="xs" />
                  <span className="min-w-0 flex-1 truncate text-[13.5px]">{person.name}</span>
                  <UnblockButton userId={person.userId} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Note>Blocking is a two-way silence: neither side can start a conversation.</Note>
      </div>
    </Page>
  )
}
