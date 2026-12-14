import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getChannel, channelMedia } from '@/lib/services/channels'
import { Page, Panel } from '@/components/layout/page'
import { EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Channel media' }
export const dynamic = 'force-dynamic'

export default async function ChannelMediaPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params
  const auth = await requireUser(`/app/channels/${channelId}/media`)
  const channel = await getChannel(channelId, auth.userId).catch(() => null)
  if (!channel) notFound()
  const media = await channelMedia(channelId, auth.userId)
  return (
    <Page title="Channel media" description={channel.name} back={{ href: `/app/channels/${channelId}`, label: 'channel' }}>
      <div className="space-y-3">
        {media.length === 0 ? (
          <EmptyState title="No media yet" description="Photos, videos and documents posted to this channel appear here." />
        ) : (
          <Panel title={`${media.length} file${media.length === 1 ? '' : 's'}`}>
            <ul className="divide-y divide-[var(--divider)]">
              {media.map((item) => (
                <li key={item.updateId} className="flex items-center gap-2 py-2.5">
                  <a className="min-w-0 flex-1 truncate text-[13px] text-[var(--primary)]" href={item.url}>{item.name}</a>
                  <span className="shrink-0 text-[11.5px] text-[var(--muted)]">{item.type} · {formatDateTime(item.createdAt)}</span>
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
