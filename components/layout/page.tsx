import Link from 'next/link'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

/**
 * Shared page chrome for every non-chat surface. Keeping one implementation means spacing,
 * heading scale and the mobile "back" affordance cannot drift between modules.
 */
export function Page({
  title,
  description,
  action,
  back,
  children,
  className,
  wide,
}: {
  title: string
  description?: string
  action?: ReactNode
  back?: { href: string; label?: string }
  children: ReactNode
  className?: string
  wide?: boolean
}) {
  return (
    <div className="min-h-full bg-[var(--bg)]">
      <header className="sticky top-0 z-10 bg-[var(--header)] dark:bg-[#202c33]">
        <div className={cn('mx-auto flex h-[59px] items-center gap-2 px-3 sm:px-4', wide ? 'max-w-5xl' : 'max-w-3xl')}>
          {back ? (
            <Link
              href={back.href}
              aria-label={back.label ? `Back to ${back.label}` : 'Back'}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--text)] hover:bg-[var(--divider)] dark:hover:bg-[#374248]"
            >
              <ChevronLeft className="h-[22px] w-[22px]" aria-hidden />
            </Link>
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[16px] font-medium text-[var(--text)]">{title}</h1>
            {description ? (
              <p className="truncate text-[13px] text-[var(--text-secondary)]">{description}</p>
            ) : null}
          </div>
          {action}
        </div>
      </header>
      <div
        className={cn(
          'mx-auto min-h-[calc(100dvh-59px)] bg-[var(--surface)] pb-24 sm:pb-10',
          wide ? 'max-w-5xl' : 'max-w-3xl',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function Rows({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul
      className={cn('divide-y divide-[var(--divider)] bg-[var(--surface)] dark:divide-[#222d34]', className)}
    >
      {children}
    </ul>
  )
}

export function Row({
  icon,
  title,
  description,
  meta,
  href,
  trailing,
  onClick,
  className,
}: {
  icon?: ReactNode
  title: string
  description?: string | null
  meta?: string | null
  href?: string
  trailing?: ReactNode
  onClick?: () => void
  className?: string
}) {
  const inner = (
    <>
      {icon ? (
        <span className="grid h-10 w-10 shrink-0 place-items-center text-[var(--primary)] dark:text-[#00a884]">{icon}</span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[15px] text-[var(--text)]">{title}</span>
          {meta ? <span className="shrink-0 text-[12px] text-[var(--text-muted)]">{meta}</span> : null}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-[13.5px] text-[var(--text-secondary)]">{description}</span>
        ) : null}
      </span>
      {trailing ?? (href ? <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden /> : null)}
    </>
  )
  const base =
    'flex w-full items-center gap-3 px-4 py-[13px] text-left transition hover:bg-[var(--divider)] dark:hover:bg-[#202c33]'
  if (href) {
    return (
      <li>
        <Link href={href} className={cn(base, className)}>
          {inner}
        </Link>
      </li>
    )
  }
  if (onClick) {
    return (
      <li>
        <button type="button" onClick={onClick} className={cn(base, className)}>
          {inner}
        </button>
      </li>
    )
  }
  return <li className={cn('flex items-center gap-3 px-4 py-3', className)}>{inner}</li>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13.5px] text-[var(--text-secondary)]">{label}</span>
      {children}
      {hint ? <span className="text-[11.5px] text-[var(--text-muted)]">{hint}</span> : null}
    </div>
  )
}

export function Panel({
  title,
  description,
  children,
  footer,
  className,
}: {
  title?: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}) {
  return (
    <section className={cn('bg-[var(--surface)]', className)}>
      {title ? (
        <header className="px-4 pb-2 pt-5">
          <h2 className="text-[14px] font-medium text-[var(--primary)] dark:text-[#00a884]">{title}</h2>
          {description ? <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{description}</p> : null}
        </header>
      ) : null}
      <div className="px-4 py-3">{children}</div>
      {footer ? <footer className="border-t border-[var(--divider)] px-4 py-3 dark:border-[#222d34]">{footer}</footer> : null}
    </section>
  )
}

export function Stats({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-[7.5px] bg-[var(--bg)] p-3 dark:bg-[#182229]">
          <dt className="text-[12px] text-[var(--text-muted)]">{item.label}</dt>
          <dd className="mt-1 text-[19px] font-medium text-[var(--text)]">{item.value}</dd>
          {item.hint ? <dd className="text-[12.5px] text-[var(--text-secondary)]">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <p
      className={cn(
        'rounded-[7.5px] px-3 py-2.5 text-[13.5px] leading-relaxed',
        tone === 'warn'
          ? 'bg-[color-mix(in_srgb,var(--warning)_12%,transparent)] text-[var(--warning)]'
          : 'bg-[var(--bg)] text-[var(--text-secondary)] dark:bg-[#182229]',
      )}
    >
      {children}
    </p>
  )
}
