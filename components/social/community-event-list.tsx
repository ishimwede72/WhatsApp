'use client'

import { useState } from 'react'
import { Button, EmptyState, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import { formatDateTime } from '@/lib/utils/time'

export function CommunityEventList({
  communityId,
  events,
}: {
  communityId: string
  events: { id: string; title: string; description: string | null; location: string | null; startsAt: string; myRsvp: string | null; going: number }[]
}) {
  const [state, setState] = useState(events)

  async function rsvp(eventId: string, response: 'going' | 'maybe' | 'declined') {
    try {
      await api.post(`/api/communities/${communityId}/events/${eventId}/rsvp`, { response })
      setState((prev) => prev.map((e) => (e.id === eventId ? { ...e, myRsvp: response, going: response === 'going' ? e.going + (e.myRsvp === 'going' ? 0 : 1) : Math.max(0, e.going - (e.myRsvp === 'going' ? 1 : 0)) } : e)))
      toast(`RSVP saved: ${response}`, 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  if (state.length === 0) {
    return <EmptyState title="No events scheduled" description="Community events show up here with RSVP controls." />
  }

  return (
    <ul className="space-y-2">
      {state.map((event) => (
        <li key={event.id} className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[14px] font-semibold">{event.title}</p>
          {event.description ? <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">{event.description}</p> : null}
          <p className="mt-1 text-[11.5px] text-[var(--muted)]">
            {formatDateTime(event.startsAt)} · {event.location ?? 'No location'} · {event.going} going
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(['going', 'maybe', 'declined'] as const).map((response) => (
              <Button
                key={response}
                size="sm"
                variant={event.myRsvp === response ? 'primary' : 'outline'}
                onClick={() => rsvp(event.id, response)}
              >
                {response === 'going' ? 'Going' : response === 'maybe' ? 'Maybe' : 'Can’t go'}
              </Button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  )
}
