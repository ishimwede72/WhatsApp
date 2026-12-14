'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function JoinCommunityButton({ communityId }: { communityId: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  return (
    <Button
      size="sm"
      loading={pending}
      onClick={async () => {
        setPending(true)
        try {
          await api.post(`/api/communities/${communityId}/join`, {})
          toast('Joined community', 'success')
          router.refresh()
        } catch (error) {
          toast(errorMessage(error), 'error')
        } finally {
          setPending(false)
        }
      }}
    >
      Join
    </Button>
  )
}
