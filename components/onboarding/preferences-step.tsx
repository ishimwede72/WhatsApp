'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { Preferences, PrivacySettings } from '@/lib/services/settings'

export function OnboardingPreferencesStep({ preferences, privacy }: { preferences: Preferences; privacy: PrivacySettings }) {
  const router = useRouter()
  const [theme, setTheme] = useState(preferences.theme)
  const [sendOnEnter, setSendOnEnter] = useState(preferences.sendOnEnter)
  const [readReceipts, setReadReceipts] = useState(privacy.readReceipts)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await Promise.all([
        api.patch('/api/settings/appearance', { theme, sendOnEnter }),
        api.patch('/api/settings/privacy', { readReceipts }),
      ])
      toast('Preferences saved', 'success')
      router.push('/onboarding/complete')
    } catch (error) {
      toast(errorMessage(error), 'error')
      setPending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-[13px] font-medium">Theme</p>
        <Segmented
          ariaLabel="Theme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' },
          ]}
        />
      </div>
      <div className="divide-y divide-[var(--divider)] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4">
        <Switch label="Send with Enter" description="Shift+Enter adds a new line" checked={sendOnEnter} onChange={setSendOnEnter} />
        <Switch label="Read receipts" description="Turning this off also hides other people's receipts" checked={readReceipts} onChange={setReadReceipts} />
      </div>
      <div className="flex gap-2">
        <Button onClick={save} loading={pending}>Save and finish</Button>
        <Button variant="ghost" onClick={() => router.push('/onboarding/complete')}>Skip</Button>
      </div>
    </div>
  )
}
