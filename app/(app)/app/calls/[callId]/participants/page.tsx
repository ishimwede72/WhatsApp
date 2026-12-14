import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getCall } from '@/lib/services/calls'
import { Page, Rows, Row } from '@/components/layout/page'
import { Avatar, Badge } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Call participants' }
export const dynamic = 'force-dynamic'

export default async function CallParticipantsPage({ params }: { params: Promise<{ callId: string }> }) {
  const { callId } = await params
  const auth = await requireUser(`/app/calls/${callId}/participants`)
  const call = await getCall(callId, auth.userId).catch(() => null)
  if (!call) notFound()
  return (
    <Page title="Participants" description={`${call.participants.length} invited`} back={{ href: `/app/calls/${callId}`, label: 'call' }}>
      <Rows>
        {call.participants.map((p) => (
          <Row
            key={p.id}
            icon={<Avatar name={p.name} src={p.avatarUrl} size="xs" />}
            title={p.name}
            description={`${p.isMuted ? 'muted · ' : ''}${p.joinedAt ? `joined ${formatDateTime(p.joinedAt)}` : 'not joined'}`}
            trailing={<Badge tone={p.state === 'joined' ? 'success' : 'neutral'}>{p.state}</Badge>}
          />
        ))}
      </Rows>
    </Page>
  )
}
