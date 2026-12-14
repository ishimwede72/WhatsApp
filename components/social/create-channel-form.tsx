'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Select, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

const CATEGORIES = ['general', 'news', 'design', 'technology', 'community', 'sports', 'music']

export function CreateChannelForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [handle, setHandle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('general')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      const res = await api.post<{ id: string }>('/api/channels', { name, handle, description: description || undefined, category })
      toast('Channel created', 'success')
      router.push(`/app/channels/${res.data.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Channel name" htmlFor="name" hint="What people see at the top of your channel">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required />
      </FormField>
      <FormField label="Handle" htmlFor="handle" hint="Lowercase letters, numbers and underscores. Unique across the instance.">
        <Input
          id="handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
          minLength={3}
          maxLength={30}
          required
          placeholder="design_notes"
        />
      </FormField>
      <FormField label="Description" htmlFor="description">
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} />
      </FormField>
      <FormField label="Category" htmlFor="category">
        <Select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
      </FormField>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending} disabled={name.trim().length < 2 || handle.length < 3}>Create channel</Button>
    </form>
  )
}
