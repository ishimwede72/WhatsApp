import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Panel } from '@/components/layout/page'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Group info' }

export default async function GroupInfoPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/info`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  return (
    <Page title="Group info" back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <Panel title={group.name} description={group.description ?? 'No description'}>
        <dl className="grid gap-2 text-[13px]">
          <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Members</dt><dd>{group.members.length}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Owner</dt><dd>{group.members.find((m) => m.role === 'owner')?.name ?? '—'}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Invite code</dt><dd className="font-mono">{group.inviteCode ?? 'disabled'}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-[var(--text-secondary)]">Oldest member</dt><dd>{group.members.at(-1)?.joinedAt ? formatDateTime(group.members.at(-1)!.joinedAt) : '—'}</dd></div>
        </dl>
      </Panel>
    </Page>
  )
}
