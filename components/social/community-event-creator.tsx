'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FormField, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CommunityEventCreator({ communityId }: { communityId: string }) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [pending, setPending] = useState(false)

  return (
    <div className="space-y-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-[13.5px] font-medium">Create an event</p>
      <FormField label="Title" htmlFor="event-title"><Input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /></FormField>
      <FormField label="Description" htmlFor="event-description"><Textarea id="event-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={2} /></FormField>
      <FormField label="Location" htmlFor="event-location"><Input id="event-location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} /></FormField>
      <FormField label="Starts" htmlFor="event-start"><Input id="event-start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></FormField>
      <Button
        loading={pending}
        disabled={!title.trim() || !startsAt}
        onClick={async () => {
          setPending(true)
          try {
            await api.post(`/api/communities/${communityId}/events`, {
              title,
              description: description || undefined,
              location: location || undefined,
              startsAt: new Date(startsAt).toISOString(),
            })
            setTitle('')
            setDescription('')
            setLocation('')
            setStartsAt('')
            toast('Event created', 'success')
            router.refresh()
          } catch (error) {
            toast(errorMessage(error), 'error')
          } finally {
            setPending(false)
          }
        }}
      >
        Create event
      </Button>
    </div>
  )
}
