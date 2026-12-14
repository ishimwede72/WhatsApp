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
      <header className="sticky top-0 z-10 border-b border-[var(--divider)] bg-[var(--surface)]/95 backdrop-blur">
        <div className={cn('mx-auto flex items-center gap-3 px-4 py-3 sm:px-6', wide ? 'max-w-5xl' : 'max-w-3xl')}>
          {back ? (
            <Link
              href={back.href}
              aria-label={back.label ? `Back to ${back.label}` : 'Back'}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--divider)] hover:text-[var(--text)]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </Link>
          ) : null}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[17px] font-semibold tracking-tight text-[var(--text)]">{title}</h1>
            {description ? (
              <p className="truncate text-[12.5px] text-[var(--text-secondary)]">{description}</p>
            ) : null}
          </div>
          {action}
        </div>
      </header>
      <div className={cn('mx-auto px-4 py-5 pb-24 sm:px-6 sm:pb-10', wide ? 'max-w-5xl' : 'max-w-3xl', className)}>
        {children}
      </div>
    </div>
  )
}

export function Rows({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul
      className={cn(
        'divide-y divide-[var(--divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]',
        className,
      )}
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
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[13.5px] font-medium text-[var(--text)]">{title}</span>
          {meta ? <span className="shrink-0 text-[11.5px] text-[var(--text-muted)]">{meta}</span> : null}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-[12.5px] text-[var(--text-secondary)]">{description}</span>
        ) : null}
      </span>
      {trailing ?? (href ? <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden /> : null)}
    </>
  )
  const base = 'flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--divider)]'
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
      <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">{label}</span>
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
    <section
      className={cn(
        'overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]',
        className,
      )}
    >
      {title ? (
        <header className="border-b border-[var(--divider)] px-4 py-3">
          <h2 className="text-[13.5px] font-semibold text-[var(--text)]">{title}</h2>
          {description ? <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{description}</p> : null}
        </header>
      ) : null}
      <div className="px-4 py-4">{children}</div>
      {footer ? <footer className="border-t border-[var(--divider)] px-4 py-3">{footer}</footer> : null}
    </section>
  )
}

export function Stats({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3">
          <dt className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">{item.label}</dt>
          <dd className="mt-1 text-[18px] font-semibold text-[var(--text)]">{item.value}</dd>
          {item.hint ? <dd className="text-[11.5px] text-[var(--text-secondary)]">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <p
      className={cn(
        'rounded-[var(--radius-md)] border px-3 py-2 text-[12.5px] leading-relaxed',
        tone === 'warn'
          ? 'border-[var(--warning)] bg-[var(--surface)] text-[var(--warning)]'
          : 'border-[var(--border)] bg-[var(--sidebar)] text-[var(--text-secondary)]',
      )}
    >
      {children}
    </p>
  )
}
