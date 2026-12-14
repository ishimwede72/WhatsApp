'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Input, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

export function CategoryManager({ categories }: { categories: { id: string; name: string; productCount: number }[] }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [pending, setPending] = useState(false)

  async function add() {
    if (!name.trim()) return
    setPending(true)
    try {
      await api.post('/api/business/categories', { name })
      setName('')
      toast('Category added', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setPending(false)
    }
  }

  async function remove(id: string) {
    try {
      await api.del(`/api/business/categories?id=${id}`)
      toast('Category removed', 'success')
      router.refresh()
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" aria-label="New category name" maxLength={60} />
        <Button onClick={add} loading={pending} disabled={!name.trim()}>Add</Button>
      </div>
      <ul className="divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
        {categories.map((category) => (
          <li key={category.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium">{category.name}</p>
              <p className="text-[11.5px] text-[var(--muted)]">{category.productCount} product{category.productCount === 1 ? '' : 's'}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => remove(category.id)}>Delete</Button>
          </li>
        ))}
        {categories.length === 0 ? <li className="px-4 py-3 text-[13px] text-[var(--text-secondary)]">No categories yet.</li> : null}
      </ul>
      <p className="text-[11.5px] text-[var(--muted)]">Deleting a category leaves its products uncategorised; it does not delete products.</p>
    </div>
  )
}
