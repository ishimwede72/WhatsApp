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
        'inline-grid shrink-0 place-items-center rounded-full',
        size === 'sm' ? 'h-[52px] w-[52px] p-[2px]' : 'h-[58px] w-[58px] p-[2.5px]',
        viewed ? 'bg-[var(--border)] dark:bg-[#374248]' : 'bg-[#25d366]',
      )}
    >
      <span className="grid h-full w-full place-items-center rounded-full bg-[var(--surface)] p-[2.5px]">{children}</span>
    </span>
  )
}
