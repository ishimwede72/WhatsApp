'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

type Values = {
  name: string
  category: string
  description: string
  address: string
  website: string
  email: string
  phone: string
}

export function BusinessProfileForm({ initial }: { initial: Values }) {
  const router = useRouter()
  const [values, setValues] = useState(initial)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function set<K extends keyof Values>(key: K, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault()
        setPending(true)
        setError(null)
        try {
          await api.put('/api/business', {
            name: values.name,
            category: values.category || undefined,
            description: values.description || undefined,
            address: values.address || undefined,
            website: values.website || undefined,
            email: values.email || undefined,
            phone: values.phone || undefined,
          })
          toast('Business profile saved', 'success')
          router.push('/app/business/profile')
          router.refresh()
        } catch (err) {
          setError(errorMessage(err))
        } finally {
          setPending(false)
        }
      }}
      noValidate
    >
      <FormField label="Business name" htmlFor="name"><Input id="name" value={values.name} onChange={(e) => set('name', e.target.value)} minLength={2} maxLength={80} required /></FormField>
      <FormField label="Category" htmlFor="category"><Input id="category" value={values.category} onChange={(e) => set('category', e.target.value)} maxLength={60} /></FormField>
      <FormField label="Description" htmlFor="description"><Textarea id="description" value={values.description} onChange={(e) => set('description', e.target.value)} maxLength={1000} rows={3} /></FormField>
      <FormField label="Address" htmlFor="address"><Input id="address" value={values.address} onChange={(e) => set('address', e.target.value)} maxLength={300} /></FormField>
      <FormField label="Website" htmlFor="website"><Input id="website" type="url" value={values.website} onChange={(e) => set('website', e.target.value)} placeholder="https://" maxLength={300} /></FormField>
      <FormField label="Email" htmlFor="email"><Input id="email" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} maxLength={200} /></FormField>
      <FormField label="Phone" htmlFor="phone"><Input id="phone" type="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} maxLength={40} /></FormField>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending} disabled={values.name.trim().length < 2}>Save profile</Button>
    </form>
  )
}
