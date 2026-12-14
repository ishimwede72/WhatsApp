'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Switch, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CreateCommunityForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      const res = await api.post<{ id: string }>('/api/communities', { name, description: description || undefined, isPublic })
      toast('Community created with an announcements group', 'success')
      router.push(`/app/communities/${res.data.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Community name" htmlFor="name">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required />
      </FormField>
      <FormField label="Description" htmlFor="description" hint="What is this community about?">
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} />
      </FormField>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4">
        <Switch label="Public community" description="Anyone can find and join. Private needs an invite." checked={isPublic} onChange={setIsPublic} />
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending} disabled={name.trim().length < 2}>Create community</Button>
    </form>
  )
}
