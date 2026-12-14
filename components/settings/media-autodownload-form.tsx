'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function MediaAutodownloadForm({ initial }: { initial: Record<string, boolean> }) {
  const router = useRouter()
  const [state, setState] = useState({ photos: initial.photos ?? true, videos: initial.videos ?? false, documents: initial.documents ?? false })
  const [pending, setPending] = useState(false)

  return (
    <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
      <p className="text-[13.5px] font-medium">Auto-download</p>
      <Switch label="Photos" checked={state.photos} onChange={(v) => setState({ ...state, photos: v })} />
      <Switch label="Videos" checked={state.videos} onChange={(v) => setState({ ...state, videos: v })} />
      <Switch label="Documents" checked={state.documents} onChange={(v) => setState({ ...state, documents: v })} />
      <Button
        size="sm"
        loading={pending}
        onClick={async () => {
          setPending(true)
          try {
            await api.patch('/api/settings/appearance', { mediaAutodownload: state })
            toast('Auto-download saved', 'success')
            router.refresh()
          } catch (error) {
            toast(errorMessage(error), 'error')
          } finally {
            setPending(false)
          }
        }}
      >
        Save
      </Button>
    </div>
  )
}
