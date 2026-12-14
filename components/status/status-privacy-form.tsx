'use client'

import { useState } from 'react'
import { Button, Segmented, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'
import type { PrivacySettings } from '@/lib/services/settings'

export function StatusPrivacyForm({ initial }: { initial: PrivacySettings['status'] }) {
  const [value, setValue] = useState<PrivacySettings['status']>(initial)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await api.patch('/api/settings/privacy', { status: value })
      toast('Status privacy updated', 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Segmented
        ariaLabel="Default status audience"
        value={value}
        onChange={setValue}
        options={[
          { value: 'contacts', label: 'My contacts' },
          { value: 'contacts_except', label: 'Contacts except…' },
          { value: 'selected', label: 'Only share with…' },
          { value: 'everyone', label: 'Everyone' },
        ]}
      />
      <Button onClick={save} loading={pending}>Save default</Button>
    </div>
  )
}
