import { Mail } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { listInvitations } from '@/lib/services/groups'
import { Page, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { InvitationList } from '@/components/groups/invitation-list'

export const metadata = { title: 'Group invitations' }
export const dynamic = 'force-dynamic'

export default async function GroupInvitationsPage() {
  const auth = await requireUser('/app/groups/invitations')
  const invitations = await listInvitations(auth.userId)
  return (
    <Page title="Invitations" description={`${invitations.length} pending`} back={{ href: '/app/groups', label: 'groups' }}>
      {invitations.length === 0 ? (
        <EmptyState icon={<Mail className="h-6 w-6" aria-hidden />} title="No pending invitations" description="When an admin invites you to a group it appears here." />
      ) : (
        <InvitationList invitations={invitations} />
      )}
      <div className="mt-4">
        <Note>Joining a group shares your name and about text with its members. You can leave at any time.</Note>
      </div>
    </Page>
  )
}
