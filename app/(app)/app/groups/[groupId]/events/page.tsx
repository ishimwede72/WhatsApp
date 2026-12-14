import { notFound } from 'next/navigation'
import { CalendarClock } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { getGroupForUser } from '@/lib/services/groups'
import { Page, Note } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'

export const metadata = { title: 'Group events' }

export default async function GroupEventsPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params
  const auth = await requireUser(`/app/groups/${groupId}/events`)
  let group
  try {
    group = await getGroupForUser(groupId, auth.userId)
  } catch {
    notFound()
  }
  return (
    <Page title="Events" description={group.name} back={{ href: `/app/groups/${groupId}`, label: group.name }}>
      <EmptyState
        icon={<CalendarClock className="h-6 w-6" aria-hidden />}
        title="No events scheduled"
        description="Events with dates, places and RSVPs are managed inside communities today. Group events reuse the same storage and will land here next."
      />
      <div className="mt-4">
        <Note>
          Honest status: this page is a real route with a real access check, but event creation for plain groups is not
          implemented. Community events are fully working under <span className="font-mono">/app/communities/[id]/events</span>.
        </Note>
      </div>
    </Page>
  )
}
