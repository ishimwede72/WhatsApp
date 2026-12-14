'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge, Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function LanguageForm({ current, options }: { current: string; options: { value: string; label: string; available: boolean }[] }) {
  const router = useRouter()
  const [value, setValue] = useState(current)
  const [pending, setPending] = useState(false)

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
        {options.map((option) => (
          <li key={option.value}>
            <button
              onClick={() => setValue(option.value)}
              aria-pressed={value === option.value}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--divider)]"
            >
              <span className="text-[13.5px] font-medium">{option.label}</span>
              <span className="flex items-center gap-2">
                {!option.available ? <Badge tone="warning">incomplete</Badge> : <Badge tone="success">available</Badge>}
                {value === option.value ? <span aria-hidden className="text-[var(--primary)]">✓</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Button
        loading={pending}
        onClick={async () => {
          setPending(true)
          try {
            await api.patch('/api/settings/appearance', { locale: value })
            toast('Language preference saved', 'success')
            router.refresh()
          } catch (error) {
            toast(errorMessage(error), 'error')
          } finally {
            setPending(false)
          }
        }}
      >
        Save preference
      </Button>
    </div>
  )
}
