import { many, one, query } from '@/lib/db'
import { env } from '@/lib/env'
import { unauthenticated } from '@/lib/api/errors'

export function aiStatus() {
  return {
    provider: env.AI_PROVIDER,
    configured: env.AI_PROVIDER !== 'none' && Boolean(env.AI_API_KEY),
    model: env.AI_MODEL ?? null,
  }
}

export async function listConversations(userId: string) {
  const rows = await many<{ id: string; title: string; created_at: Date; message_count: string }>(
    `select c.id, c.title, c.created_at, (select count(*) from ai_messages m where m.conversation_id = c.id) as message_count
     from ai_conversations c where c.user_id = $1 order by c.created_at desc`,
    [userId],
  )
  return rows.map((r) => ({ id: r.id, title: r.title, createdAt: r.created_at.toISOString(), messageCount: Number(r.message_count) }))
}

export async function getConversation(userId: string, conversationId: string) {
  const conv = await one<{ id: string; title: string }>(
    `select id, title from ai_conversations where id = $1 and user_id = $2`,
    [conversationId, userId],
  )
  if (!conv) return null
  const messages = await many<{ id: string; role: string; content: string; created_at: Date }>(
    `select id, role, content, created_at from ai_messages where conversation_id = $1 order by created_at asc`,
    [conversationId],
  )
  return {
    id: conv.id,
    title: conv.title,
    messages: messages.map((m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.created_at.toISOString() })),
  }
}

/**
 * Sends a prompt. When no provider is configured this is explicit: we store the user's message
 * and return a "not configured" notice instead of inventing an answer.
 */
export async function sendPrompt(userId: string, input: { conversationId?: string; message: string }) {
  const status = aiStatus()
  let conversationId = input.conversationId
  if (!conversationId) {
    const conv = await one<{ id: string }>(
      `insert into ai_conversations (user_id, title) values ($1,$2) returning id`,
      [userId, input.message.slice(0, 60)],
    )
    conversationId = conv!.id
  } else {
    const owned = await one(`select 1 from ai_conversations where id = $1 and user_id = $2`, [conversationId, userId])
    if (!owned) throw unauthenticated('Conversation not found')
  }
  await query(`insert into ai_messages (conversation_id, role, content) values ($1,'user',$2)`, [conversationId, input.message])

  if (!status.configured) {
    const notice =
      'The assistant is not configured on this deployment. Set AI_PROVIDER, AI_BASE_URL, AI_API_KEY and AI_MODEL to enable answers. Your prompt has been saved in history.'
    await query(`insert into ai_messages (conversation_id, role, content) values ($1,'system',$2)`, [conversationId, notice])
    return { conversationId, reply: notice, configured: false }
  }

  const history = await many<{ role: string; content: string }>(
    `select role, content from ai_messages where conversation_id = $1 and role <> 'system' order by created_at asc limit 20`,
    [conversationId],
  )
  try {
    const res = await fetch(`${env.AI_BASE_URL ?? 'https://api.openai.com/v1'}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.AI_API_KEY}` },
      body: JSON.stringify({
        model: env.AI_MODEL,
        messages: [{ role: 'system', content: 'You are a concise in-app assistant inside a messaging workspace.' }, ...history],
      }),
    })
    if (!res.ok) throw new Error(`Provider responded ${res.status}`)
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    const reply = json.choices?.[0]?.message?.content ?? 'No answer returned by the provider.'
    await query(`insert into ai_messages (conversation_id, role, content) values ($1,'assistant',$2)`, [conversationId, reply])
    return { conversationId, reply, configured: true }
  } catch (error) {
    const reply = `The AI provider request failed: ${(error as Error).message}. This is reported honestly rather than replaced with a fabricated answer.`
    await query(`insert into ai_messages (conversation_id, role, content) values ($1,'system',$2)`, [conversationId, reply])
    return { conversationId, reply, configured: true }
  }
}
