import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getChannel, listUpdates } from '@/lib/services/channels'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Channel updates' }
export const dynamic = 'force-dynamic'

export default async function ChannelUpdatesPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  const auth = await requireUser(`/app/channels/${channelId}/updates`)
  const channel = await getChannel(channelId, auth.userId).catch(() => null)
  if (!channel) notFound()
  const updates = await listUpdates(channelId, auth.userId, 60)
  return (
    <Page title="Channel updates" description={`${updates.length} post${updates.length === 1 ? '' : 's'} in ${channel.name}`} back={{ href: `/app/channels/${channelId}`, label: 'channel' }}>
      {updates.length === 0 ? (
        <EmptyState title="No updates" description="Nothing has been published to this channel yet." />
      ) : (
        <Panel>
          <ul className="divide-y divide-[var(--divider)]">
            {updates.map((update) => (
              <li key={update.id} className="py-2.5">
                <p className="whitespace-pre-wrap text-[13.5px]">{update.content ?? 'Media update'}</p>
                <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">{update.authorName ?? 'Channel'} · {formatDateTime(update.createdAt)}</p>
                {update.poll ? <p className="mt-1 text-[12px] text-[var(--primary)]">Poll: {update.poll.question}</p> : null}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  )
}
