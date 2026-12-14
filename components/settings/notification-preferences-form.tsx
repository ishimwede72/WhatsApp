'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function NotificationPreferencesForm({
  initial,
}: {
  initial: { desktopEnabled: boolean; previews: string; groupMentionsOnly: boolean; messageSound: boolean; callSound: boolean }
}) {
  const router = useRouter()
  const [state, setState] = useState(initial)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await api.patch('/api/settings/notifications', state)
      toast('Notification settings saved', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
      <Switch label="Desktop alerts" description="Requires browser permission" checked={state.desktopEnabled} onChange={(v) => setState({ ...state, desktopEnabled: v })} />
      <Switch label="Group messages: mentions only" description="Only notify when someone writes @you" checked={state.groupMentionsOnly} onChange={(v) => setState({ ...state, groupMentionsOnly: v })} />
      <Switch label="Message sound" checked={state.messageSound} onChange={(v) => setState({ ...state, messageSound: v })} />
      <Switch label="Call ringtone" checked={state.callSound} onChange={(v) => setState({ ...state, callSound: v })} />
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Message previews</p>
        <Segmented
          ariaLabel="Message previews"
          value={state.previews}
          onChange={(v) => setState({ ...state, previews: v })}
          options={[
            { value: 'full', label: 'Full text' },
            { value: 'sender', label: 'Sender only' },
            { value: 'none', label: 'No preview' },
          ]}
        />
      </div>
      <Button onClick={save} loading={pending}>Save notifications</Button>
    </div>
  )
}
