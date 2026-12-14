'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Switch, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ChannelMuteToggle({ channelId, muted, following }: { channelId: string; muted: boolean; following: boolean }) {
  const router = useRouter()
  const [isFollowing, setIsFollowing] = useState(following)
  const [isMuted, setIsMuted] = useState(muted)
  const [pending, setPending] = useState(false)

  async function toggleFollow(next: boolean) {
    setIsFollowing(next)
    try {
      if (next) await api.post(`/api/channels/${channelId}/follow`)
      else await api.del(`/api/channels/${channelId}/follow`)
      toast(next ? 'Following channel' : 'Unfollowed channel', 'success')
      router.refresh()
    } catch (error) {
      setIsFollowing(!next)
      toast(errorMessage(error), 'error')
    }
  }

  async function toggleMute(next: boolean) {
    setIsMuted(next)
    try {
      await api.post(`/api/channels/${channelId}/mute`, { muted: next })
      toast(next ? 'Notifications muted' : 'Notifications on', 'success')
    } catch (error) {
      setIsMuted(!next)
      toast(errorMessage(error), 'error')
    }
  }

  return (
    <div className="space-y-3">
      <div className="divide-y divide-[var(--divider)] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4">
        <Switch label="Following" description="Get this channel in your updates list" checked={isFollowing} onChange={toggleFollow} />
        <Switch label="Mute notifications" description="Keep following but stay quiet" checked={isMuted} onChange={toggleMute} disabled={!isFollowing} />
      </div>
      <Button
        variant="outline"
        loading={pending}
        onClick={async () => {
          setPending(true)
          await toggleFollow(!isFollowing)
          setPending(false)
        }}
      >
        {isFollowing ? 'Unfollow channel' : 'Follow channel'}
      </Button>
    </div>
  )
}
