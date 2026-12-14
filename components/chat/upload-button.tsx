'use client'
import * as React from 'react'
import { Paperclip, X } from 'lucide-react'
import { api } from '@/lib/api/client'
import { toast } from '@/components/ui'
import { formatBytes } from '@/lib/utils/format'
import type { Message } from './conversation-workspace'

const ACCEPT = 'image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip'

export function UploadButton({
  conversationId,
  onSent,
}: {
  conversationId: string
  onSent: (message: Message) => void
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [queue, setQueue] = React.useState<{ file: File; progress: number }[]>([])
  const [sending, setSending] = React.useState(false)

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return
    setSending(true)
    for (const file of Array.from(files).slice(0, 5)) {
      const entry = { file, progress: 0 }
      setQueue((prev) => [...prev, entry])
      try {
        const form = new FormData()
        form.append('file', file)
        const media = await api.upload<{ id: string; kind: string; name: string; mimeType: string; size: number }>(
          '/api/media/upload',
          form,
          (pct) => setQueue((prev) => prev.map((q) => (q.file === file ? { ...q, progress: pct } : q))),
        )
        const { data } = await api.post<Message>('/api/messages', {
          conversationId,
          type: media.kind === 'voice' ? 'voice' : media.kind,
          clientNonce: crypto.randomUUID(),
          attachmentIds: [media.id],
          content: null,
        })
        onSent(data)
      } catch (error) {
        toast(`${file.name}: ${(error as Error).message}`, 'error')
      } finally {
        setQueue((prev) => prev.filter((q) => q.file !== file))
      }
    }
    setSending(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        aria-label="Attach files"
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={sending}
        aria-label="Attach a file"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] disabled:opacity-50"
      >
        <Paperclip className="h-[19px] w-[19px]" />
      </button>
      {queue.length ? (
        <div className="fixed bottom-24 left-1/2 z-40 w-full max-w-sm -translate-x-1/2 space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-3 shadow-e3">
          {queue.map((q) => (
            <div key={q.file.name} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="truncate">{q.file.name}</span>
                <span className="tabular-nums text-[var(--muted)]">
                  {q.progress}% · {formatBytes(q.file.size)}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--divider)]" role="progressbar" aria-valuenow={q.progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-[var(--primary)] transition-[width]" style={{ width: `${q.progress}%` }} />
              </div>
            </div>
          ))}
          <p className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
            <X className="h-3 w-3" /> Uploads run in order; keep this tab open.
          </p>
        </div>
      ) : null}
    </>
  )
}
