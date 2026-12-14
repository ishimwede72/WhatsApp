'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar, Button, toast } from '@/components/ui'
import { UploadField, type UploadedMedia } from '@/components/media/upload-field'
import { api, errorMessage } from '@/lib/api/client'

export function ProfilePhotoForm({ userId, name, avatarUrl }: { userId: string; name: string; avatarUrl: string | null }) {
  const router = useRouter()
  const [preview, setPreview] = useState<string | null>(avatarUrl)
  const [mediaId, setMediaId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function save(next: string | null) {
    setPending(true)
    try {
      await api.patch(`/api/users/${userId}`, { avatarMediaId: next })
      toast(next ? 'Profile photo updated' : 'Profile photo removed', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3">
        <Avatar name={name} src={preview} size="xl" />
        <UploadField
          label="Upload a new photo"
          accept="image/*"
          onUploaded={(media: UploadedMedia) => {
            setMediaId(media.id)
            setPreview(media.previewUrl ?? `/api/media/${media.id}`)
          }}
          hint="JPEG, PNG or WebP up to 8 MB"
        />
      </div>
      <div className="flex gap-2">
        <Button loading={pending} disabled={!mediaId} onClick={() => save(mediaId)}>Use this photo</Button>
        <Button variant="outline" loading={pending} onClick={() => save(null)} disabled={!preview}>Remove photo</Button>
      </div>
    </div>
  )
}
