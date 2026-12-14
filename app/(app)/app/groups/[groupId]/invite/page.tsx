import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Panel, Note } from '@/components/layout/page'
import { InviteCodePanel } from '@/components/groups/invite-code-panel'

export const metadata = { title: 'Invite to group' }

export default async function GroupInvitePage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/invite`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const me = group.members.find((m) => m.id === auth.userId)
  const canManage = me?.role === 'owner' || me?.role === 'admin'
  return (
    <Page title="Invite people" description={group.name} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <InviteCodePanel groupId={groupId} code={group.inviteCode} canManage={canManage} />
      <div className="mt-4">
        <Panel title="How the invite link works">
          <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            Anyone with the code can join this group. Rotating the code invalidates the previous link immediately.
            Members who join this way appear in the group with the member role.
          </p>
        </Panel>
      </div>
      <div className="mt-3">
        <Note>Treat the link like a key: it does not expire unless you rotate it.</Note>
      </div>
    </Page>
  )
}
