'use client'

import * as React from 'react'
import { Paperclip, Upload } from 'lucide-react'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatBytes } from '@/lib/utils/format'

export type UploadedMedia = {
  id: string
  kind: string
  name: string
  mimeType: string
  size: number
  previewUrl?: string | null
}

/**
 * Generic media uploader. Uploads first (POST /api/media/upload) and hands the resulting media row
 * to the caller, which decides whether it becomes a message, an avatar, a status or a product image.
 */
export function UploadField({
  label = 'Choose a file',
  accept,
  onUploaded,
  hint,
}: {
  label?: string
  accept?: string
  onUploaded: (media: UploadedMedia) => void
  hint?: string
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [progress, setProgress] = React.useState<number | null>(null)
  const [name, setName] = React.useState<string | null>(null)

  async function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    setName(file.name)
    setProgress(0)
    try {
      const form = new FormData()
      form.append('file', file)
      const media = await api.upload<UploadedMedia>('/api/media/upload', form, (pct) => setProgress(pct))
      onUploaded(media)
      toast(`${media.name} uploaded`, 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        aria-label={label}
        onChange={(e) => void handleFiles(e.target.files)}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} loading={progress !== null}>
        <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden /> {label}
      </Button>
      {progress !== null ? (
        <div className="flex items-center gap-2 text-[11.5px] text-[var(--text-secondary)]">
          <span className="truncate">{name}</span>
          <span className="tabular-nums">{progress}%</span>
        </div>
      ) : null}
      {hint ? <p className="text-[11.5px] text-[var(--text-muted)]">{hint}</p> : null}
    </div>
  )
}

export function AttachmentPill({ media }: { media: UploadedMedia }) {
  return (
    <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12.5px]">
      <Paperclip className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{media.name}</span>
      <span className="shrink-0 tabular-nums text-[var(--muted)]">{formatBytes(media.size)}</span>
    </div>
  )
}
