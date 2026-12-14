'use client'

import { useState } from 'react'
import { Button, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { cn } from '@/lib/utils/cn'

type Message = { id: string; role: string; content: string; createdAt?: string }

export function AiChat({
  initial,
  configured,
  provider,
}: {
  initial: { id: string; title: string; messages: Message[] } | null
  configured: boolean
  provider: string
}) {
  const [conversationId, setConversationId] = useState(initial?.id ?? null)
  const [messages, setMessages] = useState<Message[]>(initial?.messages ?? [])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)

  async function send(event: React.FormEvent) {
    event.preventDefault()
    const message = input.trim()
    if (!message) return
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: 'user', content: message }])
    setInput('')
    setPending(true)
    try {
      const res = await api.post<{ conversationId: string; reply: string; configured: boolean }>('/api/ai/chat', {
        conversationId: conversationId ?? undefined,
        message,
      })
      setConversationId(res.data.conversationId)
      setMessages((prev) => [...prev, { id: `reply-${Date.now()}`, role: res.data.configured ? 'assistant' : 'system', content: res.data.reply }])
    } catch (error) {
      toast(errorMessage(error), 'error')
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: 'system', content: `Request failed: ${errorMessage(error)}` }])
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-3">
      {!configured ? (
        <p className="rounded-[var(--radius-md)] border border-[var(--warning)] bg-[var(--surface)] px-3 py-2 text-[12.5px] text-[var(--warning)]">
          No provider ({provider}) is configured. Prompts are saved but answers will be an explicit notice.
        </p>
      ) : null}
      <div className="min-h-[260px] space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-3">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-[var(--text-secondary)]">Ask something to get started.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'max-w-[85%] whitespace-pre-wrap rounded-[var(--radius-md)] px-3 py-2 text-[13px]',
                message.role === 'user'
                  ? 'ml-auto bg-[var(--bubble-out)] text-[var(--text)]'
                  : message.role === 'system'
                    ? 'bg-[var(--warning)]/10 text-[var(--warning)]'
                    : 'bg-[var(--divider)] text-[var(--text)]',
              )}
            >
              {message.content}
            </div>
          ))
        )}
      </div>
      <form onSubmit={send} className="flex items-end gap-2">
        <Textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={4000} placeholder="Ask the assistant…" aria-label="Prompt" />
        <Button type="submit" loading={pending} disabled={!input.trim()}>Send</Button>
      </form>
    </div>
  )
}
