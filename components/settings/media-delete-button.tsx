'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function MediaDeleteButton({ mediaId }: { mediaId: string }) {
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
          await api.del(`/api/media/${mediaId}/delete`)
          toast('File deleted', 'success')
          router.refresh()
        } catch (error) {
          toast(errorMessage(error), 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      Delete
    </Button>
  )
}
