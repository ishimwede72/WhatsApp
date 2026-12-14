'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Segmented, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function SettingsThemeControl({
  theme,
  density,
  fontScale,
}: {
  theme: 'light' | 'dark' | 'system'
  density: 'comfortable' | 'compact'
  fontScale: number
}) {
  const router = useRouter()
  const [mode, setMode] = useState(theme)
  const [compact, setCompact] = useState(density)
  const [scale, setScale] = useState(String(fontScale))

  async function patch(next: Record<string, unknown>) {
    try {
      await api.patch('/api/settings/appearance', next)
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Theme</p>
        <Segmented
          ariaLabel="Theme"
          value={mode}
          onChange={(next) => {
            setMode(next)
            void patch({ theme: next })
          }}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' },
          ]}
        />
      </div>
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Density</p>
        <Segmented
          ariaLabel="Density"
          value={compact}
          onChange={(next) => {
            setCompact(next)
            void patch({ density: next })
          }}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' },
          ]}
        />
      </div>
      <div>
        <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Text size</p>
        <Segmented
          ariaLabel="Text size"
          value={scale}
          onChange={(next) => {
            setScale(next)
            void patch({ fontScale: Number(next) })
          }}
          options={[
            { value: '0.9', label: 'Small' },
            { value: '1', label: 'Default' },
            { value: '1.15', label: 'Large' },
          ]}
        />
      </div>
    </div>
  )
}
