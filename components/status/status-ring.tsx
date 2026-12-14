import * as React from 'react'
import { cn } from '@/lib/utils/cn'

/** Circular progress ring used around avatars in the updates list. */
export function StatusRing({
  viewed,
  size = 'md',
  children,
}: {
  viewed: boolean
  size?: 'sm' | 'md'
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full p-[2px]',
        size === 'sm' ? 'h-11 w-11' : 'h-14 w-14',
        viewed ? 'bg-[var(--border)]' : 'bg-[conic-gradient(var(--primary),var(--primary),var(--primary))]',
      )}
    >
      <span className="grid h-full w-full place-items-center rounded-full bg-[var(--surface)] p-[2px]">{children}</span>
    </span>
  )
}
