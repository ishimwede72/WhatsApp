'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CommunitySettingsForm({ communityId, initial }: { communityId: string; initial: { name: string; description: string } }) {
  const router = useRouter()
  const [name, setName] = useState(initial.name)
  const [description, setDescription] = useState(initial.description)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.patch(`/api/communities/${communityId}`, { name, description })
      toast('Community updated', 'success')
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Name" htmlFor="name"><Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required /></FormField>
      <FormField label="Description" htmlFor="description"><Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} /></FormField>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending}>Save</Button>
    </form>
  )
}
