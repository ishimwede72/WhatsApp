'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { Preferences } from '@/lib/services/settings'

export function AccessibilityForm({ preferences }: { preferences: Preferences }) {
  const router = useRouter()
  const [reducedMotion, setReducedMotion] = useState(preferences.reducedMotion)
  const [scale, setScale] = useState(String(preferences.fontScale))
  const [density, setDensity] = useState(preferences.density)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await api.patch('/api/settings/appearance', { reducedMotion, fontScale: Number(scale), density })
      toast('Accessibility preferences saved', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
      <Switch label="Reduce motion" description="Disables pop and slide animations" checked={reducedMotion} onChange={setReducedMotion} />
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Text size</p>
        <Segmented
          ariaLabel="Text size"
          value={scale}
          onChange={setScale}
          options={[
            { value: '0.9', label: 'Small' },
            { value: '1', label: 'Default' },
            { value: '1.15', label: 'Large' },
            { value: '1.3', label: 'Larger' },
          ]}
        />
      </div>
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Density</p>
        <Segmented
          ariaLabel="Density"
          value={density}
          onChange={setDensity}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' },
          ]}
        />
      </div>
      <Button onClick={save} loading={pending}>Save</Button>
    </div>
  )
}
