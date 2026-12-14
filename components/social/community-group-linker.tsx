'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Select, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CommunityGroupLinker({ communityId, options }: { communityId: string; options: { id: string; name: string }[] }) {
  const router = useRouter()
  const [groupId, setGroupId] = useState(options[0]?.id ?? '')
  const [pending, setPending] = useState(false)

  if (options.length === 0) {
    return <p className="text-[13px] text-[var(--text-secondary)]">All of your groups are already linked.</p>
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="mb-2 text-[13.5px] font-medium">Link one of your groups</p>
      <div className="flex flex-wrap gap-2">
        <Select value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label="Group to link" className="max-w-xs">
          {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
        </Select>
        <Button
          loading={pending}
          onClick={async () => {
            setPending(true)
            try {
              await api.post(`/api/communities/${communityId}/groups`, { groupId })
              toast('Group linked', 'success')
              router.refresh()
            } catch (error) {
              toast(errorMessage(error), 'error')
            } finally {
              setPending(false)
            }
          }}
        >
          Link group
        </Button>
      </div>
    </div>
  )
}
