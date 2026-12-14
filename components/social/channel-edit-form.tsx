'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Select, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

const CATEGORIES = ['general', 'news', 'design', 'technology', 'community', 'sports', 'music']

export function ChannelEditForm({
  channelId,
  initial,
  isOwner,
}: {
  channelId: string
  initial: { name: string; description: string; category: string }
  isOwner: boolean
}) {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [description, setDescription] = useState(initial.description)
  const [category, setCategory] = useState(initial.category)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOwner) {
    return (
      <p className="rounded-[var(--radius-md)] border border-[var(--warning)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--warning)]">
        Only the channel owner can edit this channel.
      </p>
    )
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.patch(`/api/channels/${channelId}`, { name, description, category })
      toast('Channel updated', 'success')
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Name" htmlFor="name">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required />
      </FormField>
      <FormField label="Description" htmlFor="description">
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} />
      </FormField>
      <FormField label="Category" htmlFor="category">
        <Select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </FormField>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending}>Save changes</Button>
    </form>
  )
}
