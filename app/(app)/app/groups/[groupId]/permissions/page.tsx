import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page } from '@/components/layout/page'
import { GroupPermissionsForm } from '@/components/groups/group-permissions-form'

export const metadata = { title: 'Group permissions' }

export default async function GroupPermissionsPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/permissions`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const me = group.members.find((m) => m.id === auth.userId)
  return (
    <Page title="Permissions" description={group.name} back={{ href: `/app/groups/${groupId}/settings`, label: 'settings' }}>
      <GroupPermissionsForm
        groupId={groupId}
        initial={group.permissions}
        canEdit={me?.role === 'owner' || me?.role === 'admin'}
      />
    </Page>
  )
}
