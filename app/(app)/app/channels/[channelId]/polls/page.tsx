import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getChannel, channelPolls } from '@/lib/services/channels'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Channel polls' }
export const dynamic = 'force-dynamic'

export default async function ChannelPollsPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  const auth = await requireUser(`/app/channels/${channelId}/polls`)
  const channel = await getChannel(channelId, auth.userId).catch(() => null)
  if (!channel) notFound()
  const polls = await channelPolls(channelId, auth.userId)
  return (
    <Page title="Channel polls" description={channel.name} back={{ href: `/app/channels/${channelId}`, label: 'channel' }}>
      <div className="space-y-3">
        {polls.length === 0 ? (
          <EmptyState title="No polls" description="Polls published to this channel are listed here with their options." />
        ) : (
          <Panel title={`${polls.length} poll${polls.length === 1 ? '' : 's'}`}>
            <ul className="divide-y divide-[var(--divider)]">
              {polls.map((poll) => (
                <li key={poll.updateId} className="py-2.5">
                  <p className="text-[13.5px] font-medium">{poll.question}</p>
                  <ul className="mt-1 grid gap-0.5 text-[12.5px] text-[var(--text-secondary)]">
                    {poll.options.map((option) => <li key={option}>· {option}</li>)}
                  </ul>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">{formatDateTime(poll.createdAt)}</p>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <p className="text-[12.5px]"><Link className="text-[var(--primary)]" href={`/app/channels/${channelId}`}>Back to channel</Link></p>
      </div>
    </Page>
  )
}
