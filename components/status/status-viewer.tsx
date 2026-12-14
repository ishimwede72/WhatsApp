'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { Button, ConfirmDialog, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

const REACTIONS = ['❤️', '😂', '😮', '😢', '🔥', '👍']

export function StatusViewer({
  status,
  currentUserId,
}: {
  status: {
    id: string
    type: 'text' | 'image' | 'video'
    content: string | null
    background: string | null
    caption: string | null
    mediaUrl: string | null
    isMine: boolean
  }
  currentUserId: string
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)

  async function react(emoji: string) {
    try {
      await api.post(`/api/status/${status.id}/reactions`, { emoji })
      toast(`Reacted ${emoji}`, 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  async function remove() {
    setPending(true)
    try {
      await api.del(`/api/status/${status.id}`)
      toast('Status deleted', 'success')
      router.push('/app/updates')
    } catch (error) {
      toast(errorMessage(error), 'error')
      setPending(false)
      setConfirming(false)
    }
  }

  return (
    <div className="space-y-3">
      <div
        className="grid min-h-[280px] place-items-center overflow-hidden rounded-[var(--radius-lg)] p-6 text-center"
        style={{ background: status.type === 'text' ? status.background ?? 'var(--primary)' : 'var(--surface)' }}
      >
        {status.type === 'text' ? (
          <p className="max-w-md whitespace-pre-wrap text-[20px] font-medium leading-snug text-white">{status.content}</p>
        ) : status.type === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={status.mediaUrl ?? ''} alt={status.caption ?? 'Status media'} className="max-h-[60vh] rounded-[var(--radius-md)] object-contain" />
        ) : (
          <video src={status.mediaUrl ?? ''} controls className="max-h-[60vh] rounded-[var(--radius-md)]" />
        )}
      </div>
      {status.caption ? <p className="text-[13.5px] text-[var(--text-secondary)]">{status.caption}</p> : null}
      <div className="flex flex-wrap items-center gap-1.5">
        {REACTIONS.map((emoji) => (
          <button
            key={emoji}
            onClick={() => react(emoji)}
            aria-label={`React with ${emoji}`}
            className="grid h-9 w-9 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[16px] hover:border-[var(--primary)]"
          >
            {emoji}
          </button>
        ))}
        {status.isMine ? (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setConfirming(true)}>
            <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden /> Delete
          </Button>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirming}
        title="Delete this status?"
        description="It disappears for everyone immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={remove}
      />
      <p className="text-[11.5px] text-[var(--muted)]">Viewing as {status.isMine ? 'the author' : 'a viewer'} · {currentUserId.slice(0, 8)}</p>
    </div>
  )
}
