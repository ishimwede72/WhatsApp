import { requireUser } from '@/lib/auth/session'
import { getProfileCompletion } from '@/lib/services/users'
import { listOwnSessions } from '@/lib/services/auth'
import { Page, Panel, Stats, Note } from '@/components/layout/page'
import { SessionList } from '@/components/settings/session-list'
import { AccountDangerZone } from '@/components/settings/account-danger-zone'

export const metadata = { title: 'Account & data' }
export const dynamic = 'force-dynamic'

export default async function AccountSettingsPage() {
  const auth = await requireUser('/app/settings/account')
  const [completion, sessions] = await Promise.all([getProfileCompletion(auth.userId), listOwnSessions(auth.userId, auth.sessionId)])
  return (
    <Page title="Account & data" description="Export, sessions and deletion" back={{ href: '/app/settings', label: 'settings' }}>
      <div className="space-y-4">
        <Stats items={[
          { label: 'Sessions', value: String(sessions.length) },
          { label: 'Contacts', value: String(completion.contactCount) },
          { label: 'Name', value: auth.user.name.split(' ')[0] },
          { label: 'Email', value: auth.user.emailVerified ? 'verified' : 'unverified' },
        ]} />
        <Panel title="Export data">
          <p className="text-[13px] text-[var(--text-secondary)]">Download your account data as JSON.</p>
          <a className="mt-2 inline-flex rounded-[var(--radius-md)] border border-[var(--border)] px-3 py-2 text-[13px] font-semibold" href="/api/settings/export" download>Download export</a>
        </Panel>
        <Panel title="Sessions">
          <SessionList sessions={sessions} />
        </Panel>
        <AccountDangerZone />
        <Note>Deletion anonymises your profile immediately; it is not a reversible “deactivate”.</Note>
      </div>
    </Page>
  )
}
