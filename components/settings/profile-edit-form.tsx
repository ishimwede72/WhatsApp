'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ProfileEditForm({
  userId,
  initialName,
  initialAbout,
  focusAbout,
}: {
  userId: string
  initialName: string
  initialAbout: string
  focusAbout?: boolean
}) {
  const router = useRouter()
  const [name, setName] = useState(initialName)
  const [about, setAbout] = useState(initialAbout)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await api.patch(`/api/users/${userId}`, { name, about })
      toast('Profile updated', 'success')
      router.refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Name" htmlFor="name" hint="2–60 characters">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required autoFocus={!focusAbout} />
      </FormField>
      <FormField label="About" htmlFor="about" hint={`${about.length}/139`}>
        <Textarea id="about" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={139} rows={3} autoFocus={focusAbout} />
      </FormField>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending} disabled={name.trim().length < 2}>Save profile</Button>
    </form>
  )
}
