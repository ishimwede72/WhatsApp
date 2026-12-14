'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { PrivacySettings } from '@/lib/services/settings'

export function AdvancedPrivacyForm({ privacy, sendOnEnter }: { privacy: PrivacySettings; sendOnEnter: boolean }) {
  const router = useRouter()
  const [days, setDays] = useState(String(privacy.disappearingDefault ?? 0))
  const [pref, setPref] = useState(sendOnEnter)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await Promise.all([
        api.patch('/api/settings/privacy', { disappearingDefault: Number(days) || null }),
        api.patch('/api/settings/appearance', { sendOnEnter: pref }),
      ])
      toast('Advanced settings saved', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Default disappearing messages</p>
        <Segmented
          ariaLabel="Default disappearing messages"
          value={days}
          onChange={setDays}
          options={[
            { value: '0', label: 'Off' },
            { value: '3600', label: '1 hour' },
            { value: '86400', label: '24 hours' },
            { value: '604800', label: '7 days' },
          ]}
        />
      </div>
      <Switch label="Send with Enter" description="Shift+Enter inserts a newline" checked={pref} onChange={setPref} />
      <Button onClick={save} loading={pending}>Save</Button>
    </div>
  )
}
