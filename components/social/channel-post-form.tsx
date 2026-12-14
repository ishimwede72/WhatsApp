'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Segmented, Textarea, toast } from '@/components/ui'
import { UploadField, type UploadedMedia } from '@/components/media/upload-field'
import { api, errorMessage } from '@/lib/api/client'

export function ChannelPostForm({ channelId, isOwner }: { channelId: string; isOwner: boolean }) {
  const router = useRouter()
  const [mode, setMode] = useState<'text' | 'media' | 'poll'>('text')
  const [content, setContent] = useState('')
  const [media, setMedia] = useState<UploadedMedia | null>(null)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOwner) {
    return (
      <p className="rounded-[var(--radius-md)] border border-[var(--warning)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--warning)]">
        Only the channel owner can publish updates.
      </p>
    )
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    const cleaned = options.map((o) => o.trim()).filter(Boolean)
    if (mode === 'text' && !content.trim()) return setError('Write something first')
    if (mode === 'media' && !media) return setError('Upload a file first')
    if (mode === 'poll' && (!question.trim() || cleaned.length < 2)) return setError('A poll needs a question and two options')
    setPending(true)
    try {
      await api.post(`/api/channels/${channelId}/updates`, {
        type: mode === 'media' ? (media?.kind === 'video' ? 'video' : 'image') : mode,
        content: mode === 'poll' ? content || undefined : content || undefined,
        mediaId: media?.id,
        poll: mode === 'poll' ? { question, options: cleaned } : undefined,
      })
      toast('Update published', 'success')
      setContent('')
      setQuestion('')
      setOptions(['', ''])
      setMedia(null)
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Segmented
        ariaLabel="Update type"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'text', label: 'Text' },
          { value: 'media', label: 'Media' },
          { value: 'poll', label: 'Poll' },
        ]}
      />
      <FormField label={mode === 'poll' ? 'Context (optional)' : 'Message'} htmlFor="content">
        <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} maxLength={4000} rows={4} placeholder={mode === 'poll' ? 'Why are you asking?' : 'Write your update…'} />
      </FormField>
      {mode === 'media' ? (
        <UploadField label="Attach media" accept="image/*,video/*" onUploaded={setMedia} hint="Images and videos up to your per-file limit" />
      ) : null}
      {mode === 'poll' ? (
        <>
          <FormField label="Question" htmlFor="question">
            <Input id="question" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} />
          </FormField>
          {options.map((option, index) => (
            <FormField key={index} label={`Option ${index + 1}`} htmlFor={`option-${index}`}>
              <Input
                id={`option-${index}`}
                value={option}
                onChange={(e) => setOptions((prev) => prev.map((o, i) => (i === index ? e.target.value : o)))}
                maxLength={120}
              />
            </FormField>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setOptions((prev) => [...prev, ''])} disabled={options.length >= 6}>
            Add option
          </Button>
        </>
      ) : null}
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending}>Publish update</Button>
    </form>
  )
}
