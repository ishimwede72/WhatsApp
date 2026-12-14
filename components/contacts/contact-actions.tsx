'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessageCircle, Phone, Star, Video } from 'lucide-react'
import { Button, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ContactActions({
  contactId,
  userId,
  isFavorite,
  blocked,
}: {
  contactId: string
  userId: string
  isFavorite: boolean
  blocked: boolean
}) {
  const router = useRouter()
  const [favorite, setFavorite] = useState(isFavorite)
  const [pending, setPending] = useState<string | null>(null)

  async function message() {
    setPending('message')
    try {
      const res = await api.post<{ id: string }>('/api/conversations', { type: 'direct', participantId: userId })
      router.push(`/app/chat/${res.data.id}`)
    } catch (error) {
      toast(errorMessage(error), 'error')
      setPending(null)
    }
  }

  async function toggleFavorite() {
    const next = !favorite
    setPending('favorite')
    try {
      await api.patch(`/api/contacts/${contactId}`, { isFavorite: next })
      setFavorite(next)
      toast(next ? 'Added to favorites' : 'Removed from favorites', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={message} loading={pending === 'message'} disabled={blocked}>
        <MessageCircle className="mr-1.5 h-4 w-4" aria-hidden /> Message
      </Button>
      <Link href={`/app/calls/new?contact=${userId}`} className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] font-semibold">
        <Phone className="h-4 w-4" aria-hidden /> Call
      </Link>
      <Link href={`/app/calls/new?contact=${userId}&type=video`} className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] font-semibold">
        <Video className="h-4 w-4" aria-hidden /> Video
      </Link>
      <Button variant="outline" onClick={toggleFavorite} loading={pending === 'favorite'}>
        <Star className="mr-1.5 h-4 w-4" aria-hidden /> {favorite ? 'Favorited' : 'Favorite'}
      </Button>
    </div>
  )
}
