import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/session'
import { getMessage } from '@/lib/services/messages'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Message' }

export default async function MessagePage({ params }: { params: Promise<{ messageId: string }> }) {
  const { messageId } = await params
  const auth = await requireUser(`/app/messages/${messageId}`)
  const message = await getMessage(auth.userId, messageId).catch(() => null)
  if (!message) notFound()
  return (
    <Page title="Message" back={{ href: `/app/chat/${message.conversationId}`, label: 'chat' }}>
      <div className="space-y-4">
        <Panel title={message.sender?.name ?? 'Unknown sender'}>
          <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed">{message.content ?? 'Attachment only'}</p>
          <p className="mt-2 text-[11.5px] text-[var(--muted)]">{formatDateTime(message.createdAt)}</p>
          <div className="mt-2 flex gap-2">
            <Badge tone="neutral">{message.type}</Badge>
            {message.editedAt ? <Badge tone="info">edited</Badge> : null}
            {message.isPinned ? <Badge tone="primary">pinned</Badge> : null}
            {message.isStarred ? <Badge tone="success">starred</Badge> : null}
          </div>
        </Panel>
        <Panel title="Actions">
          <ul className="grid gap-1.5 text-[13px]">
            <li><Link className="text-[var(--primary)]" href={`/app/messages/${messageId}/details`}>Delivery details</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/messages/${messageId}/thread`}>Thread</Link></li>
            <li><Link className="text-[var(--primary)]" href={`/app/messages/${messageId}/attachments`}>Attachments</Link></li>
          </ul>
        </Panel>
        <Note>Message actions such as edit, delete, pin and star are available from the chat workspace menu.</Note>
      </div>
    </Page>
  )
}
