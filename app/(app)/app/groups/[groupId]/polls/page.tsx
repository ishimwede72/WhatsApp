import { notFound } from 'next/navigation'
import { BarChart3 } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'

export const metadata = { title: 'Group polls' }

export default async function GroupPollsPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/polls`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  return (
    <Page title="Polls" description={group.name} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" aria-hidden />}
        title="No polls here yet"
        description="Poll voting is implemented for communities and channels. Group-scoped polls are queued — this page does not pretend otherwise."
      />
      <div className="mt-4">
        <Note>Working alternatives: community polls and channel polls both record real votes with per-user deduplication.</Note>
      </div>
    </Page>
  )
}
