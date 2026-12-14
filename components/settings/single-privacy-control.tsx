'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { PrivacySettings } from '@/lib/services/settings'

const AUDIENCE = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'contacts', label: 'My contacts' },
  { value: 'nobody', label: 'Nobody' },
] as const

export function SinglePrivacyControl({ field, value }: { field: keyof PrivacySettings; value: string | boolean | number | null }) {
  const router = useRouter()
  const [current, setCurrent] = useState(value)
  const [pending, setPending] = useState(false)

  async function save(next: string | boolean) {
    setPending(true)
    setCurrent(next)
    try {
      await api.patch('/api/settings/privacy', { [field]: next })
      toast('Privacy setting saved', 'success')
      router.refresh()
    } catch (error) {
      setCurrent(value)
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  if (typeof value === 'boolean') {
    return <Switch label="Enabled" description="Saved to your account" checked={Boolean(current)} onChange={save} disabled={pending} />
  }

  if (field === 'status') {
    return (
      <Segmented
        ariaLabel="Status audience"
        value={String(current)}
        onChange={(next) => save(next)}
        options={[
          { value: 'contacts', label: 'My contacts' },
          { value: 'contacts_except', label: 'Contacts except…' },
          { value: 'selected', label: 'Only share with…' },
          { value: 'everyone', label: 'Everyone' },
        ]}
      />
    )
  }

  return (
    <div className="space-y-3">
      <Segmented ariaLabel="Audience" value={String(current)} onChange={(next) => save(next)} options={[...AUDIENCE]} />
      {pending ? <p className="text-[11.5px] text-[var(--muted)]">Saving…</p> : null}
      <Button variant="outline" size="sm" onClick={() => router.back()}>Back</Button>
    </div>
  )
}
