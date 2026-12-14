'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ScheduledMessageActions({ messageId }: { messageId: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  return (
    <Button
      size="sm"
      variant="ghost"
      loading={pending}
      onClick={async () => {
        setPending(true)
        try {
          await api.del(`/api/messages/scheduled/${messageId}`)
          toast('Scheduled message cancelled', 'success')
          router.refresh()
        } catch (error) {
          toast(errorMessage(error), 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      Cancel
    </Button>
  )
}
