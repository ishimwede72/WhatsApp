'use client'
import * as React from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  className,
  autoFocus,
  onSubmit,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
  onSubmit?: () => void
}) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit?.()
      }}
      className={cn('relative', className)}
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-[35px] w-full rounded-lg border border-transparent bg-[var(--divider)] pl-10 pr-10 text-[15px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:bg-[var(--surface)] focus:outline-none dark:bg-[#202c33] dark:focus:bg-[#2a3942]"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--muted)] hover:text-[var(--text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </form>
  )
}
