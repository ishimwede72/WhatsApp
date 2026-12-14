'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FieldError, FormField, Input, Select, Switch, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function ProductForm({
  categories,
  productId,
  initial,
}: {
  categories: { id: string; name: string }[]
  productId?: string
  initial?: { name: string; description: string; price: string; currency: string; categoryId: string; isAvailable: boolean }
}) {
  const router = useRouter()
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [price, setPrice] = useState(initial?.price ?? '')
  const [currency, setCurrency] = useState(initial?.currency ?? 'USD')
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '')
  const [available, setAvailable] = useState(initial?.isAvailable ?? true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        setPending(true)
        setError(null)
        const priceCents = Math.round(Number(price) * 100)
        if (!Number.isFinite(priceCents) || priceCents < 0) {
          setError('Enter a valid price')
          setPending(false)
          return
        }
        try {
          const body = {
            name,
            description: description || undefined,
            priceCents,
            currency,
            categoryId: categoryId || null,
            isAvailable: available,
          }
          if (productId) {
            await api.patch(`/api/business/products/${productId}`, body)
            toast('Product updated', 'success')
            router.push(`/app/business/catalog/${productId}`)
          } else {
            const res = await api.post<{ id: string }>('/api/business/products', body)
            toast('Product created', 'success')
            router.push(`/app/business/catalog/${res.data.id}`)
          }
          router.refresh()
        } catch (err) {
          setError(errorMessage(err))
        } finally {
          setPending(false)
        }
      }}
    >
      <FormField label="Name" htmlFor="name"><Input id="name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={120} required /></FormField>
      <FormField label="Description" htmlFor="description"><Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} /></FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Price" htmlFor="price" hint="In major units, e.g. 12.50">
          <Input id="price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} required />
        </FormField>
        <FormField label="Currency" htmlFor="currency">
          <Select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {['USD', 'EUR', 'GBP', 'RWF', 'KES', 'NGN', 'ZAR'].map((code) => <option key={code} value={code}>{code}</option>)}
          </Select>
        </FormField>
      </div>
      <FormField label="Category" htmlFor="category">
        <Select id="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Uncategorised</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </Select>
      </FormField>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-4">
        <Switch label="Available" description="Hidden products stay in your catalog but are marked unavailable" checked={available} onChange={setAvailable} />
      </div>
      <FieldError>{error}</FieldError>
      <Button type="submit" loading={pending} disabled={name.trim().length < 2 || !price}>{productId ? 'Save product' : 'Create product'}</Button>
    </form>
  )
}
