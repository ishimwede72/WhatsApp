'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MoreVertical } from 'lucide-react'
import { DropdownMenu, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function MemberRoleControls({ groupId, userId, role }: { groupId: string; userId: string; role: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function call(action: () => Promise<unknown>, message: string) {
    setBusy(true)
    try {
      await action()
      toast(message, 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <DropdownMenu
      label="Member actions"
      trigger={<MoreVertical className="h-4 w-4" aria-hidden />}
      items={[
        role === 'admin'
          ? {
              label: 'Demote to member',
              disabled: busy,
              onSelect: () => call(() => api.patch(`/api/groups/${groupId}/members`, { userId, role: 'member' }), 'Member demoted'),
            }
          : {
              label: 'Promote to admin',
              disabled: busy,
              onSelect: () => call(() => api.patch(`/api/groups/${groupId}/members`, { userId, role: 'admin' }), 'Promoted to admin'),
            },
        {
          label: 'Remove from group',
          danger: true,
          disabled: busy,
          onSelect: () => call(() => api.del(`/api/groups/${groupId}/members`, { userId }), 'Member removed'),
        },
      ]}
    />
  )
}
