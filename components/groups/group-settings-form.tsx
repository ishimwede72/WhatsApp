'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LogOut, ShieldCheck } from 'lucide-react'
import { Button, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function GroupSettingsForm({
  groupId,
  initialName,
  initialDescription,
  canEdit,
  isOwner,
}: {
  groupId: string
  initialName: string
  initialDescription: string
  canEdit: boolean
  isOwner: boolean
}) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription)
  const [busy, setBusy] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.patch(`/api/groups/${groupId}`, { name: name.trim(), description: description.trim() })
      toast('Group updated', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function leave() {
    setBusy(true)
    try {
      await api.del(`/api/groups/${groupId}`)
      toast('You left the group', 'success')
      router.push('/app/groups')
    } catch (error) {
      toast(errorMessage(error), 'error')
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="g-name" className="text-[12.5px] font-medium text-[var(--text-secondary)]">Name</label>
          <Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} disabled={!canEdit} maxLength={80} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="g-desc" className="text-[12.5px] font-medium text-[var(--text-secondary)]">Description</label>
          <Textarea id="g-desc" value={description} onChange={(e) => setDescription(e.target.value)} disabled={!canEdit} rows={3} maxLength={500} />
        </div>
        {canEdit ? (
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </Button>
        ) : null}
      </form>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
        <Link href={`/app/groups/${groupId}/permissions`} className="flex items-center gap-2 px-4 py-3 text-[13.5px] font-medium hover:bg-[var(--divider)]">
          <ShieldCheck className="h-4 w-4 text-[var(--primary)]" aria-hidden /> Who can do what
        </Link>
        <button
          type="button"
          onClick={leave}
          disabled={busy || isOwner}
          className="flex w-full items-center gap-2 border-t border-[var(--divider)] px-4 py-3 text-left text-[13.5px] font-medium text-[var(--error)] hover:bg-[var(--divider)] disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" aria-hidden /> {isOwner ? 'Owners must transfer ownership first' : 'Leave group'}
        </button>
      </div>
    </div>
  )
}
