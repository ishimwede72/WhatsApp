'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function OnboardingProfileForm({ initialName, initialAbout }: { initialName: string; initialAbout: string }) {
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
      const session = await api.get<{ user: { id: string } }>('/api/auth/session')
      await api.patch(`/api/users/${session.data.user.id}`, { name, about })
      toast('Profile saved', 'success')
      router.push('/onboarding/avatar')
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <FormField label="Display name" htmlFor="name" hint="2–60 characters. Shown to people you talk to.">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required />
      </FormField>
      <FormField label="About" htmlFor="about" hint={`${about.length}/139 characters`}>
        <Textarea id="about" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={139} rows={3} placeholder="Available" />
      </FormField>
      <FieldError>{error}</FieldError>
      <div className="flex gap-2">
        <Button type="submit" loading={pending} disabled={name.trim().length < 2}>
          Save and continue
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push('/onboarding/avatar')}>
          Skip for now
        </Button>
      </div>
    </form>
  )
}
