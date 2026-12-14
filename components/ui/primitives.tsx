'use client'
import * as React from 'react'
import { cn } from '@/lib/utils/cn'
import { initials } from '@/lib/utils/format'
import { X, AlertCircle, Inbox, RefreshCw, WifiOff } from 'lucide-react'
import { Button } from './button'

/* ------------------------------------------------------------------ Switch */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  description?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-[var(--text)]">{label}</p>
        {description ? <p className="text-[12.5px] text-[var(--text-secondary)]">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150',
          checked ? 'bg-[var(--primary)]' : 'bg-[var(--border)]',
          disabled && 'opacity-50',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-150',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ Avatar */
const AVATAR_SIZES = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-[12px]',
  md: 'h-12 w-12 text-[15px]',
  lg: 'h-20 w-20 text-[26px]',
  xl: 'h-28 w-28 text-[34px]',
}

export function Avatar({
  name,
  src,
  size = 'md',
  presence,
  ring,
  className,
}: {
  name: string
  src?: string | null
  size?: keyof typeof AVATAR_SIZES
  presence?: 'online' | 'away' | 'offline' | null
  ring?: boolean
  className?: string
}) {
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => setFailed(false), [src])
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span
        className={cn(
          'grid place-items-center overflow-hidden rounded-full bg-[var(--primary-soft)] font-semibold text-[var(--primary)]',
          AVATAR_SIZES[size],
          ring && 'ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--surface)]',
        )}
      >
        {src && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
        ) : (
          <span aria-hidden>{initials(name)}</span>
        )}
      </span>
      {presence ? (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--surface)]',
            presence === 'online'
              ? 'bg-[var(--success)]'
              : presence === 'away'
                ? 'bg-[var(--warning)]'
                : 'bg-[var(--muted)]',
          )}
          aria-label={presence}
        />
      ) : null}
    </span>
  )
}

/* ------------------------------------------------------------------- Badge */
export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info'
  className?: string
}) {
  const tones = {
    neutral: 'bg-[var(--divider)] text-[var(--text-secondary)]',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary)]',
    success: 'bg-[var(--success)]/12 text-[var(--success)]',
    warning: 'bg-[var(--warning)]/12 text-[var(--warning)]',
    error: 'bg-[var(--error)]/12 text-[var(--error)]',
    info: 'bg-[var(--info)]/12 text-[var(--info)]',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/* ------------------------------------------------------------- Tabs / pills */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; count?: number }[]
  className?: string
  ariaLabel?: string
}) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={cn('flex gap-1.5 overflow-x-auto no-scrollbar', className)}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'shrink-0 rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors',
              active
                ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'bg-[var(--divider)] text-[var(--text-secondary)] hover:text-[var(--text)]',
            )}
          >
            {opt.label}
            {typeof opt.count === 'number' ? <span className="ml-1 tabular-nums opacity-80">{opt.count}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ states */
export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[var(--muted)]" role="status">
      <RefreshCw className="h-4 w-4 animate-spin" aria-hidden />
      <span className="text-[13px]">{label}</span>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton h-4 w-full', className)} aria-hidden />
}

export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-1 p-2" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-[var(--divider)] p-2.5 last:border-b-0">
          <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-14 text-center', className)}>
      <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)] dark:bg-[#103529] dark:text-[#00a884]">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden />}
      </div>
      <div className="max-w-sm">
        <h3 className="text-[16px] font-medium text-[var(--text)]">{title}</h3>
        {description ? <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  requestId,
}: {
  title?: string
  description?: string
  onRetry?: () => void
  requestId?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center" role="alert">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--error)]/10 text-[var(--error)]">
        <AlertCircle className="h-6 w-6" aria-hidden />
      </div>
      <div className="max-w-sm">
        <h3 className="text-[15px] font-semibold text-[var(--text)]">{title}</h3>
        {description ? <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{description}</p> : null}
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
      {requestId ? (
        <details className="text-[11px] text-[var(--muted)]">
          <summary className="cursor-pointer">Reference</summary>
          <code className="select-all">{requestId}</code>
        </details>
      ) : null}
    </div>
  )
}

export function OfflineBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-[var(--warning)]/15 px-3 py-1.5 text-[12px] font-medium text-[var(--warning)]">
      <WifiOff className="h-3.5 w-3.5" aria-hidden /> You are offline — messages will send when you reconnect
    </div>
  )
}

/* ------------------------------------------------------------------ Surface */
export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-[7.5px] border border-[var(--divider)] bg-[var(--surface)]', className)}>
      {children}
    </div>
  )
}

export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <div>
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--muted)]">{title}</h2>
        {description ? <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-0 border-t border-[var(--divider)]', className)} />
}

/* ------------------------------------------------------------------- Sheet */
export function Sheet({
  open,
  onClose,
  title,
  children,
  side = 'right',
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  side?: 'right' | 'left' | 'bottom'
  footer?: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} tabIndex={-1} />
      <div
        ref={ref}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex flex-col bg-[var(--surface)] shadow-e4 animate-in',
          side === 'right' && 'ml-auto h-full w-full max-w-md',
          side === 'left' && 'mr-auto h-full w-full max-w-md',
          side === 'bottom' && 'mt-auto max-h-[85vh] w-full rounded-t-[var(--radius-xl)]',
        )}
      >
        <header className="flex items-center justify-between border-b border-[var(--divider)] px-4 py-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-[var(--divider)]">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        {footer ? <footer className="border-t border-[var(--divider)] p-3">{footer}</footer> : null}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Dialog */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: React.ReactNode
  footer?: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-black/45" aria-label="Close" onClick={onClose} tabIndex={-1} />
      <div
        ref={ref}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--surface)] p-5 shadow-e3 animate-pop"
      >
        <h2 className="text-[16px] font-semibold text-[var(--text)]">{title}</h2>
        {description ? <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{description}</p> : null}
        {children ? <div className="mt-4">{children}</div> : null}
        {footer ? <div className="mt-5 flex justify-end gap-2">{footer}</div> : null}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive,
  loading,
  onCancel,
  onConfirm,
}: {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  destructive?: boolean
  loading?: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}

/* ------------------------------------------------------------------- Toast */
type Toast = { id: number; title: string; tone: 'info' | 'success' | 'error' }
let toastSeq = 0
const toastListeners = new Set<(toasts: Toast[]) => void>()
let toasts: Toast[] = []

export function toast(title: string, tone: Toast['tone'] = 'info') {
  const item = { id: ++toastSeq, title, tone }
  toasts = [...toasts, item]
  toastListeners.forEach((l) => l(toasts))
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== item.id)
    toastListeners.forEach((l) => l(toasts))
  }, 4200)
}

export function Toaster() {
  const [items, setItems] = React.useState<Toast[]>([])
  React.useEffect(() => {
    toastListeners.add(setItems)
    return () => {
      toastListeners.delete(setItems)
    }
  }, [])
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-3">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'pointer-events-auto rounded-[var(--radius-md)] border px-3.5 py-2.5 text-[13px] font-medium shadow-e3 animate-in',
            t.tone === 'error'
              ? 'border-[var(--error)]/30 bg-[var(--error)]/12 text-[var(--error)]'
              : t.tone === 'success'
                ? 'border-[var(--success)]/30 bg-[var(--surface)] text-[var(--text)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]',
          )}
        >
          {t.title}
        </div>
      ))}
    </div>
  )
}
