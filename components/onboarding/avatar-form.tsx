'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, Button, toast } from '@/components/ui'
import { UploadField, type UploadedMedia } from '@/components/media/upload-field'
import { api, errorMessage } from '@/lib/api/client'

export function OnboardingAvatarForm({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  const router = useRouter()
  const [preview, setPreview] = useState<string | null>(avatarUrl)
  const [mediaId, setMediaId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function save() {
    if (!mediaId) {
      router.push('/onboarding/contacts')
      return
    }
    setPending(true)
    try {
      const session = await api.get<{ user: { id: string } }>('/api/auth/session')
      await api.patch(`/api/users/${session.data.user.id}`, { avatarMediaId: mediaId })
      toast('Photo saved', 'success')
      router.push('/onboarding/contacts')
    } catch (err) {
      toast(errorMessage(err), 'error')
      setPending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <Avatar name={name} src={preview} size="xl" />
        <UploadField
          label="Choose a photo"
          accept="image/*"
          onUploaded={(media: UploadedMedia) => {
            setMediaId(media.id)
            setPreview(media.previewUrl ?? `/api/media/${media.id}`)
          }}
        />
        <p className="text-[11.5px] text-[var(--text-muted)]">JPEG, PNG or WebP up to 8 MB. Images are validated by magic bytes on the server.</p>
      </div>
      <div className="flex gap-2">
        <Button onClick={save} loading={pending}>
          {mediaId ? 'Save and continue' : 'Continue without a photo'}
        </Button>
        <Button variant="ghost" onClick={() => router.push('/onboarding/contacts')}>
          Skip
        </Button>
      </div>
    </div>
  )
}
