'use client'

import { useState } from 'react'
import { Ban, Flag, Star } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button, Switch, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ContactSecurityPanel({
  contactId,
  userId,
  name,
  favorite,
  blocked,
}: {
  contactId: string
  userId: string
  name: string
  favorite: boolean
  blocked: boolean
}) {
  const router = useRouter()
  const [isFavorite, setIsFavorite] = useState(favorite)
  const [isBlocked, setIsBlocked] = useState(blocked)
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function toggleFavorite(next: boolean) {
    setIsFavorite(next)
    try {
      await api.patch(`/api/contacts/${contactId}`, { isFavorite: next })
      toast(next ? 'Added to favorites' : 'Removed from favorites', 'success')
    } catch (error) {
      setIsFavorite(!next)
      toast(errorMessage(error), 'error')
    }
  }

  async function toggleBlock(next: boolean) {
    setIsBlocked(next)
    try {
      if (next) await api.post(`/api/contacts/${contactId}/block`)
      else await api.del(`/api/contacts/${contactId}/block`)
      toast(next ? `${name} blocked` : `${name} unblocked`, 'success')
      router.refresh()
    } catch (error) {
      setIsBlocked(!next)
      toast(errorMessage(error), 'error')
    }
  }

  async function submitReport() {
    if (reason.trim().length < 3) return
    setBusy(true)
    try {
      await api.post(`/api/contacts/${contactId}/report`, { reason: reason.trim() })
      toast('Report submitted for review', 'success')
      setReporting(false)
      setReason('')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(false)
    }
  }

  void userId

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 text-[var(--primary)]" aria-hidden />
            <div>
              <p className="text-[13.5px] font-medium">Favorite</p>
              <p className="text-[12px] text-[var(--text-secondary)]">Pin this contact above the rest of your list.</p>
            </div>
          </div>
          <Switch checked={isFavorite} onChange={toggleFavorite} label="Favorite contact" />
        </div>
        <div className="border-t border-[var(--divider)] px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 text-[var(--error)]" aria-hidden />
              <div>
                <p className="text-[13.5px] font-medium">Block</p>
                <p className="text-[12px] text-[var(--text-secondary)]">Stops messages, calls, and status visibility.</p>
              </div>
            </div>
            <Switch checked={isBlocked} onChange={toggleBlock} label="Block contact" />
          </div>
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden />
            <p className="text-[13.5px] font-medium">Report this account</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setReporting((v) => !v)}>
            {reporting ? 'Cancel' : 'Report'}
          </Button>
        </div>
        {reporting ? (
          <div className="mt-3 space-y-2">
            <Textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="What happened? This goes to the deployment operator."
              aria-label="Report reason"
            />
            <Button size="sm" onClick={submitReport} disabled={busy || reason.trim().length < 3}>
              {busy ? 'Sending…' : 'Submit report'}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
