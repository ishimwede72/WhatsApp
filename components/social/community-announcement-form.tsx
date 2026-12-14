'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CommunityAnnouncementForm({ communityId }: { communityId: string }) {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [pending, setPending] = useState(false)

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <Textarea value={content} onChange={(e) => setContent(e.target.value)} maxLength={2000} rows={3} placeholder="Write an announcement for every member…" aria-label="Announcement" />
      <Button
        className="mt-2"
        loading={pending}
        disabled={!content.trim()}
        onClick={async () => {
          setPending(true)
          try {
            await api.post(`/api/communities/${communityId}/announcements`, { content })
            setContent('')
            toast('Announcement posted', 'success')
            router.refresh()
          } catch (error) {
            toast(errorMessage(error), 'error')
          } finally {
            setPending(false)
          }
        }}
      >
        Post announcement
      </Button>
    </div>
  )
}
