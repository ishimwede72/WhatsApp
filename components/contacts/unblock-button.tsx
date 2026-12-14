'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function UnblockButton({ userId }: { userId: string }) {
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
          await api.post(`/api/users/${userId}/unblock`, {})
          toast('Contact unblocked', 'success')
          router.refresh()
        } catch (error) {
          toast(errorMessage(error), 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      Unblock
    </Button>
  )
}
