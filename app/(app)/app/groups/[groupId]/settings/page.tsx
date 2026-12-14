import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page } from '@/components/layout/page'
import { GroupSettingsForm } from '@/components/groups/group-settings-form'

export const metadata = { title: 'Group settings' }

export default async function GroupSettingsPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/settings`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const me = group.members.find((m) => m.id === auth.userId)
  const canEdit = me?.role === 'owner' || me?.role === 'admin'
  return (
    <Page title="Group settings" description={group.name} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <GroupSettingsForm
        groupId={groupId}
        initialName={group.name}
        initialDescription={group.description ?? ''}
        canEdit={canEdit}
        isOwner={me?.role === 'owner'}
      />
    </Page>
  )
}
