'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Segmented, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { PrivacySettings } from '@/lib/services/settings'

const AUDIENCE = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'contacts', label: 'Contacts' },
  { value: 'nobody', label: 'Nobody' },
]

export function PrivacyForm({ privacy }: { privacy: PrivacySettings }) {
  const router = useRouter()
  const [state, setState] = useState(privacy)
  const [pending, setPending] = useState(false)

  function update<K extends keyof PrivacySettings>(key: K, value: PrivacySettings[K]) {
    setState((prev) => ({ ...prev, [key]: value }))
  }

  async function save() {
    setPending(true)
    try {
      await api.patch('/api/settings/privacy', {
        lastSeen: state.lastSeen,
        online: state.online,
        profilePhoto: state.profilePhoto,
        about: state.about,
        status: state.status,
        readReceipts: state.readReceipts,
        groups: state.groups,
        calls: state.calls,
      })
      toast('Privacy updated', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-[13.5px] font-medium">Bulk edit</p>
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Last seen</p>
          <Segmented ariaLabel="Last seen audience" value={state.lastSeen} onChange={(v) => update('lastSeen', v as PrivacySettings['lastSeen'])} options={AUDIENCE} />
        </div>
        <div>
          <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Profile photo</p>
          <Segmented ariaLabel="Profile photo audience" value={state.profilePhoto} onChange={(v) => update('profilePhoto', v as PrivacySettings['profilePhoto'])} options={AUDIENCE} />
        </div>
        <div>
          <p className="mb-1 text-[12.5px] text-[var(--text-secondary)]">Groups</p>
          <Segmented ariaLabel="Groups audience" value={state.groups} onChange={(v) => update('groups', v as PrivacySettings['groups'])} options={AUDIENCE} />
        </div>
        <Switch label="Read receipts" description="If off, you stop seeing other people's receipts too" checked={state.readReceipts} onChange={(v) => update('readReceipts', v)} />
      </div>
      <Button onClick={save} loading={pending}>Save privacy settings</Button>
    </div>
  )
}
