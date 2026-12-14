import { notFound } from 'next/navigation'
import { Shield } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Rows, Row, Note } from '@/components/layout/page'
import { Avatar } from '@/components/ui'

export const metadata = { title: 'Group admins' }

export default async function GroupAdminsPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/admins`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  const admins = group.members.filter((m) => m.role !== 'member')
  return (
    <Page title="Admins" description={`${admins.length} with elevated rights`} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <Rows>
        {admins.map((m) => (
          <Row key={m.id} icon={<Avatar name={m.name} src={m.avatarUrl} size="sm" />} title={m.name} description={m.role === 'owner' ? 'Owner — full control' : 'Admin — can edit and add members'} />
        ))}
      </Rows>
      {admins.length < 2 ? (
        <div className="mt-4">
          <Note>
            <span className="inline-flex items-center gap-1"><Shield className="h-3.5 w-3.5" aria-hidden /> Single point of failure:</span>{' '}
            with one admin, nobody else can add members if that person becomes unavailable. Promote a second admin from the
            members page.
          </Note>
        </div>
      ) : null}
    </Page>
  )
}
