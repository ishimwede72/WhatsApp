import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Rows, Row } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'
import { MemberRoleControls } from '@/components/groups/member-role-controls'

export const metadata = { title: 'Group members' }

export default async function GroupMembersPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/members`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const me = group.members.find((m) => m.id === auth.userId)
  const canManage = me?.role === 'owner' || me?.role === 'admin'
  return (
    <Page title="Members" description={`${group.members.length} people`} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <Rows>
        {group.members.map((m) => (
          <Row
            key={m.id}
            icon={<Avatar name={m.name} src={m.avatarUrl} size="sm" />}
            title={m.id === auth.userId ? `${m.name} (you)` : m.name}
            description={m.about ?? 'No about text'}
            trailing={
              canManage && m.role !== 'owner' && m.id !== auth.userId ? (
                <MemberRoleControls groupId={groupId} userId={m.id} role={m.role} />
              ) : (
                <Badge tone={m.role === 'owner' ? 'success' : m.role === 'admin' ? 'info' : 'neutral'}>{m.role}</Badge>
              )
            }
          />
        ))}
      </Rows>
    </Page>
  )
}
