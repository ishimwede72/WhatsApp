'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Select, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

const RULES: { key: string; label: string; description: string; options: { value: string; label: string }[] }[] = [
  {
    key: 'edit_group',
    label: 'Edit group info',
    description: 'Change the name, description and photo.',
    options: [
      { value: 'admins', label: 'Admins only' },
      { value: 'everyone', label: 'Everyone' },
    ],
  },
  {
    key: 'send_messages',
    label: 'Send messages',
    description: 'Who can post in the group chat.',
    options: [
      { value: 'everyone', label: 'Everyone' },
      { value: 'admins', label: 'Admins only' },
    ],
  },
  {
    key: 'add_members',
    label: 'Add members',
    description: 'Who can bring new people in.',
    options: [
      { value: 'admins', label: 'Admins only' },
      { value: 'everyone', label: 'Everyone' },
    ],
  },
  {
    key: 'approve_members',
    label: 'Approve joins',
    description: 'Who reviews requests made through the invite link.',
    options: [
      { value: 'admins', label: 'Admins only' },
      { value: 'everyone', label: 'Everyone' },
    ],
  },
]

export function GroupPermissionsForm({
  groupId,
  initial,
  canEdit,
}: {
  groupId: string
  initial: Record<string, string>
  canEdit: boolean
}) {
  const router = useRouter()
  const [values, setValues] = useState<Record<string, string>>(initial)
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      await api.put(`/api/groups/${groupId}/permissions`, values)
      toast('Permissions saved', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {RULES.map((rule) => (
        <div key={rule.key} className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13.5px] font-medium">{rule.label}</p>
              <p className="text-[12px] text-[var(--text-secondary)]">{rule.description}</p>
            </div>
            <Select
              aria-label={rule.label}
              value={values[rule.key] ?? rule.options[0].value}
              disabled={!canEdit}
              onChange={(e) => setValues((prev) => ({ ...prev, [rule.key]: e.target.value }))}
              className="w-40"
            >
              {rule.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      ))}
      {canEdit ? (
        <Button onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save permissions'}
        </Button>
      ) : (
        <p className="text-[12.5px] text-[var(--text-muted)]">Only owners and admins can change these rules.</p>
      )}
    </div>
  )
}
