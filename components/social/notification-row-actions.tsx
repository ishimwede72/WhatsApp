'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function NotificationRowActions({ notificationId, read }: { notificationId: string; read: boolean }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function mark(nextRead: boolean) {
    setPending(true)
    try {
      await api.patch(`/api/notifications/${notificationId}`, { read: nextRead })
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  async function remove() {
    setPending(true)
    try {
      await api.del(`/api/notifications/${notificationId}`)
      toast('Notification removed', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <span className="flex items-center gap-0.5">
      <Button size="sm" variant="ghost" loading={pending} onClick={() => mark(!read)} aria-label={read ? 'Mark unread' : 'Mark read'}>
        {read ? 'Unread' : 'Read'}
      </Button>
      <Button size="sm" variant="ghost" onClick={remove} aria-label="Delete notification">×</Button>
    </span>
  )
}
