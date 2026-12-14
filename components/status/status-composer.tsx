'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Segmented, Textarea, toast } from '@/components/ui'
import { UploadField, type UploadedMedia } from '@/components/media/upload-field'
import { api, errorMessage } from '@/lib/api/client'
import { cn } from '@/lib/utils/cn'

const BACKGROUNDS = ['#0E7A5F', '#1F2937', '#7C3AED', '#B45309', '#0F766E', '#BE123C']

export function StatusComposer({ kind }: { kind: 'text' | 'image' | 'video' }) {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [caption, setCaption] = useState('')
  const [background, setBackground] = useState(BACKGROUNDS[0])
  const [media, setMedia] = useState<UploadedMedia | null>(null)
  const [privacy, setPrivacy] = useState<'contacts' | 'contacts_except' | 'selected' | 'everyone'>('contacts')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function publish(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (kind === 'text' && !content.trim()) {
      setError('Write something to post')
      return
    }
    if (kind !== 'text' && !media) {
      setError('Upload a file first')
      return
    }
    setPending(true)
    try {
      await api.post('/api/status', {
        type: kind,
        content: kind === 'text' ? content : undefined,
        caption: kind === 'text' ? undefined : caption || undefined,
        background: kind === 'text' ? background : undefined,
        mediaId: media?.id,
        privacy,
      })
      toast('Status published for 24 hours', 'success')
      router.push('/app/updates')
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={publish} className="space-y-4" noValidate>
      {kind === 'text' ? (
        <>
          <div className="grid min-h-[220px] place-items-center rounded-[var(--radius-lg)] p-5" style={{ background }}>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={700}
              rows={5}
              placeholder="Type a status…"
              aria-label="Status text"
              className="border-0 bg-transparent text-center text-[18px] font-medium text-white placeholder:text-white/60 focus:ring-0"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {BACKGROUNDS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Background ${color}`}
                aria-pressed={background === color}
                onClick={() => setBackground(color)}
                className={cn('h-8 w-8 rounded-full border-2', background === color ? 'border-[var(--text)]' : 'border-transparent')}
                style={{ background: color }}
              />
            ))}
            <span className="ml-auto self-center text-[11.5px] text-[var(--muted)]">{content.length}/700</span>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <UploadField
            label={kind === 'image' ? 'Upload a photo' : 'Upload a video'}
            accept={kind === 'image' ? 'image/*' : 'video/*'}
            onUploaded={setMedia}
            hint={kind === 'image' ? 'JPEG, PNG or WebP up to 16 MB' : 'MP4 or WebM up to 64 MB'}
          />
          <FormField label="Caption" htmlFor="caption" hint="Optional, up to 300 characters">
            <Textarea id="caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} rows={2} />
          </FormField>
        </div>
      )}

      <FormField label="Who can see this" htmlFor="privacy">
        <Segmented
          ariaLabel="Status audience"
          value={privacy}
          onChange={setPrivacy}
          options={[
            { value: 'contacts', label: 'My contacts' },
            { value: 'contacts_except', label: 'Contacts except…' },
            { value: 'selected', label: 'Only share with…' },
            { value: 'everyone', label: 'Everyone' },
          ]}
        />
      </FormField>
      {privacy === 'contacts_except' || privacy === 'selected' ? (
        <p className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--sidebar)] px-3 py-2 text-[12px] text-[var(--text-secondary)]">
          Fine-grained audience lists are stored per status. Publish now and manage the list from Status privacy once it
          is saved — the current build stores the choice as an empty explicit list.
        </p>
      ) : null}

      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending}>Publish status</Button>
    </form>
  )
}
