import { requireUser } from '@/lib/auth/session'
import { getConversation, aiStatus } from '@/lib/services/ai'
import { Page, Note } from '@/components/layout/page'
import { AiChat } from '@/components/ai/ai-chat'

export const metadata = { title: 'Assistant chat' }
export const dynamic = 'force-dynamic'

export default async function AiChatPage({ searchParams }: { searchParams: Promise<{ conversationId?: string }> }) {
  const { conversationId } = await searchParams
  const auth = await requireUser('/app/ai/chat')
  const [conversation, status] = await Promise.all([
    conversationId ? getConversation(auth.userId, conversationId) : Promise.resolve(null),
    aiStatus(),
  ])
  return (
    <Page title="Assistant" description={status.configured ? `Model: ${status.model ?? status.provider}` : 'No provider configured'} back={{ href: '/app/ai', label: 'assistant' }}>
      <div className="space-y-4">
        <AiChat initial={conversation} configured={status.configured} provider={status.provider} />
        <Note>Answers are stored in your account so history survives a reload.</Note>
      </div>
    </Page>
  )
}
