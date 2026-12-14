'use client'

import { useState } from 'react'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

const DISAPPEARING = [
  { value: '0', label: 'Off' },
  { value: '3600', label: '1 hour' },
  { value: '86400', label: '24 hours' },
  { value: '604800', label: '7 days' },
]

export function ChatSettingsForm({
  conversationId,
  initial,
  sendOnEnter,
  density,
}: {
  conversationId: string
  initial: { muted: boolean; pinned: boolean; archived: boolean; favorite: boolean; disappearing: number }
  sendOnEnter: boolean
  density: 'comfortable' | 'compact'
}) {
  const [muted, setMuted] = useState(initial.muted)
  const [pinned, setPinned] = useState(initial.pinned)
  const [archived, setArchived] = useState(initial.archived)
  const [favorite, setFavorite] = useState(initial.favorite)
  const [disappearing, setDisappearing] = useState(String(initial.disappearing))
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await Promise.all([
        api.patch(`/api/conversations/${conversationId}/settings`, { muted, pinned, archived, favorite }),
        api.patch(`/api/conversations/${conversationId}/disappearing`, { seconds: Number(disappearing) }),
      ])
      toast('Chat settings saved', 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="divide-y divide-[var(--divider)] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4">
        <Switch label="Mute notifications" description="Keep the chat quiet without leaving it" checked={muted} onChange={setMuted} />
        <Switch label="Pin to top" description="Pinned chats sort above the rest" checked={pinned} onChange={setPinned} />
        <Switch label="Archive" description="Hide from the main list until a new message arrives" checked={archived} onChange={setArchived} />
        <Switch label="Add to favorites" description="Filter to favorites from the chat list" checked={favorite} onChange={setFavorite} />
      </div>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <p className="mb-2 text-[13.5px] font-medium">Disappearing messages</p>
        <Segmented ariaLabel="Disappearing messages" value={disappearing} onChange={setDisappearing} options={DISAPPEARING} />
        <p className="mt-2 text-[11.5px] text-[var(--muted)]">
          Server-side retention honours this window for new messages. Existing messages keep their original expiry.
        </p>
      </div>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[12.5px] text-[var(--text-secondary)]">
        Composer preference: {sendOnEnter ? 'Enter sends, Shift+Enter adds a line' : 'Ctrl+Enter sends'} · list density: {density}
      </div>
      <Button onClick={save} loading={pending}>Save chat settings</Button>
    </div>
  )
}
