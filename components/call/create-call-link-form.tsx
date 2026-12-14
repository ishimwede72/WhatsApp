'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Segmented, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CreateCallLinkForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [joinPolicy, setJoinPolicy] = useState<'open' | 'approval'>('approval')
  const [expiresInHours, setExpiresInHours] = useState('24')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      const res = await api.post<{ url: string; code: string }>('/api/calls/links', {
        title: title || undefined,
        joinPolicy,
        expiresInHours: expiresInHours ? Number(expiresInHours) : undefined,
        maxParticipants: 4,
      })
      toast('Call link created', 'success')
      router.push(res.data.url)
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Title" htmlFor="title" hint="Shown to people opening the link">
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Design review" />
      </FormField>
      <FormField label="Join policy" htmlFor="policy">
        <Segmented
          ariaLabel="Join policy"
          value={joinPolicy}
          onChange={setJoinPolicy}
          options={[
            { value: 'approval', label: 'Host approves' },
            { value: 'open', label: 'Anyone with link' },
          ]}
        />
      </FormField>
      <FormField label="Expires in (hours)" htmlFor="expiry" hint="Leave blank for a link that does not expire">
        <Input id="expiry" type="number" min={1} max={720} value={expiresInHours} onChange={(e) => setExpiresInHours(e.target.value)} />
      </FormField>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending}>Create link</Button>
    </form>
  )
}
