import { cn } from '@/lib/utils/cn'

/**
 * Original mark for this project: two ascending "horn" strokes inside a rounded square,
 * evoking an oryx silhouette. Drawn as SVG paths — no third-party artwork is used.
 */
export function Logo({ size = 32, className, withWordmark }: { size?: number; className?: string; withWordmark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        role="img"
        aria-label="WhatsApp workspace logo"
        className="shrink-0"
      >
        <rect width="48" height="48" rx="13" fill="var(--primary)" />
        <path d="M13 34V21.5c0-4 2.4-7.5 6.2-9.2" stroke="var(--primary-contrast)" strokeWidth="3.6" strokeLinecap="round" fill="none" opacity="0.95" />
        <path d="M35 34V21.5c0-4-2.4-7.5-6.2-9.2" stroke="var(--primary-contrast)" strokeWidth="3.6" strokeLinecap="round" fill="none" opacity="0.6" />
        <circle cx="24" cy="31" r="3.4" fill="var(--primary-contrast)" />
      </svg>
      {withWordmark ? (
        <span className="text-[15px] font-semibold tracking-tight text-[var(--text)]">Messenger</span>
      ) : null}
    </span>
  )
}
