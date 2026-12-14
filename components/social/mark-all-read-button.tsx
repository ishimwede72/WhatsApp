'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function MarkAllReadButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  return (
    <Button
      size="sm"
      variant="outline"
      loading={pending}
      onClick={async () => {
        setPending(true)
        try {
          await api.post('/api/notifications/read', { all: true })
          toast('All notifications marked read', 'success')
          router.refresh()
        } catch (error) {
          toast(errorMessage(error), 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      Mark all read
    </Button>
  )
}
