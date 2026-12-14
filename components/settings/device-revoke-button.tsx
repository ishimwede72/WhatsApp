'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, ConfirmDialog, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function DeviceRevokeButton({ deviceId }: { deviceId: string }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)

  return (
    <>
      <Button variant="danger" onClick={() => setConfirming(true)}>Revoke this device</Button>
      <ConfirmDialog
        open={confirming}
        title="Revoke device?"
        description="All sessions on this device are signed out immediately."
        confirmLabel="Revoke"
        destructive
        loading={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          setPending(true)
          try {
            await api.del(`/api/devices/${deviceId}`)
            toast('Device revoked', 'success')
            router.push('/app/profile/devices')
          } catch (error) {
            toast(errorMessage(error), 'error')
            setPending(false)
          }
        }}
      />
    </>
  )
}
