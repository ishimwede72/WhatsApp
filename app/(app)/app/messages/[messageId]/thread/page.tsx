import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getMessage } from '@/lib/services/messages'
import { many } from '@/lib/db'
import { Page, Panel, Note } from '@/components/layout/page'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Thread' }
export const dynamic = 'force-dynamic'

export default async function MessageThreadPage({ params }: { params: Promise<{ messageId: string }> }) {
  const { messageId } = await params
  const auth = await requireUser(`/app/messages/${messageId}/thread`)
  const message = await getMessage(auth.userId, messageId).catch(() => null)
  if (!message) notFound()
  const replies = await many<{ id: string; content: string | null; created_at: Date; name: string | null }>(
    `select m.id, m.content, m.created_at, u.name from messages m left join users u on u.id = m.sender_id
     where m.reply_to_id = $1 and m.deleted_at is null order by m.created_at asc`,
    [messageId],
  )
  return (
    <Page title="Thread" back={{ href: `/app/messages/${messageId}`, label: 'message' }}>
      <div className="space-y-4">
        <Panel title="Original message">
          <p className="whitespace-pre-wrap text-[13.5px]">{message.content ?? 'Attachment'}</p>
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">{message.sender?.name ?? 'Unknown'} · {formatDateTime(message.createdAt)}</p>
        </Panel>
        <Panel title={`${replies.length} repl${replies.length === 1 ? 'y' : 'ies'}`}>
          {replies.length === 0 ? (
            <p className="text-[13px] text-[var(--text-secondary)]">No replies in this thread yet. Reply from the chat workspace.</p>
          ) : (
            <ul className="space-y-3 text-[13px]">
              {replies.map((reply) => (
                <li key={reply.id}>
                  <p className="font-medium">{reply.name ?? 'Unknown'}</p>
                  <p className="whitespace-pre-wrap text-[var(--text-secondary)]">{reply.content ?? 'Attachment'}</p>
                  <p className="text-[11px] text-[var(--muted)]">{formatDateTime(reply.created_at.toISOString())}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Note>Threaded replies are stored with a parent reference. Sending a reply uses the same message endpoint with <code>parentMessageId</code>.</Note>
      </div>
    </Page>
  )
}
