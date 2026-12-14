import Link from 'next/link'
import { Sparkles } from 'lucide-react'
import { requireUser } from '@/lib/auth/session'
import { aiStatus, listConversations } from '@/lib/services/ai'
import { Page, Panel, Note } from '@/components/layout/page'
import { Badge, EmptyState } from '@/components/ui'
import { formatDateTime } from '@/lib/utils/time'

export const metadata = { title: 'Assistant' }
export const dynamic = 'force-dynamic'

export default async function AiPage() {
  const auth = await requireUser('/app/ai')
  const [status, conversations] = await Promise.all([aiStatus(), listConversations(auth.userId)])
  return (
    <Page title="Assistant" description="Ask questions inside the app" action={<Link className="text-[12.5px] font-semibold text-[var(--primary)]" href="/app/ai/chat">New chat</Link>}>
      <div className="space-y-4">
        <Panel title="Provider">
          <p className="text-[13px] text-[var(--text-secondary)]">
            {status.configured
              ? `Connected to ${status.provider}${status.model ? ` using ${status.model}` : ''}.`
              : 'No provider is configured on this deployment, so the assistant returns an explicit “not configured” notice instead of inventing answers.'}
          </p>
          <div className="mt-2"><Badge tone={status.configured ? 'success' : 'warning'}>{status.configured ? 'configured' : 'not configured'}</Badge></div>
        </Panel>
        <Panel title="History">
          {conversations.length === 0 ? (
            <EmptyState icon={<Sparkles className="h-5 w-5" aria-hidden />} title="No conversations" description="Your prompts and answers are stored per account." />
          ) : (
            <ul className="divide-y divide-[var(--divider)]">
              {conversations.map((conversation) => (
                <li key={conversation.id} className="flex items-center justify-between gap-2 py-2.5">
                  <Link href={`/app/ai/chat?conversationId=${conversation.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--primary)]">{conversation.title}</Link>
                  <span className="text-[11.5px] text-[var(--muted)]">{conversation.messageCount} msg · {formatDateTime(conversation.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="grid grid-cols-2 gap-2 text-[13px]">
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/ai/chat">Chat</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/ai/history">History</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/ai/settings">Settings</Link>
          <Link className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-medium" href="/app/ai/media">Media help</Link>
        </div>
        <Note>The assistant never sends your message history anywhere unless a provider is explicitly configured by the operator.</Note>
      </div>
    </Page>
  )
}
