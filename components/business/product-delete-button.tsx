'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, ConfirmDialog, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ProductDeleteButton({ productId }: { productId: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Delete product</Button>
      <ConfirmDialog
        open={open}
        title="Delete this product?"
        description="It is removed from the catalog immediately."
        confirmLabel="Delete"
        destructive
        loading={pending}
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          setPending(true)
          try {
            await api.del(`/api/business/products/${productId}`)
            toast('Product deleted', 'success')
            router.push('/app/business/catalog')
            router.refresh()
          } catch (error) {
            toast(errorMessage(error), 'error')
            setPending(false)
          }
        }}
      />
    </>
  )
}
