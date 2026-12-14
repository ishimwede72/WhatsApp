import { cn } from '@/lib/utils/cn'

/**
 * Project mark: a speech bubble with a handset inside, drawn as our own SVG paths.
 *
 * The shape follows the familiar messaging-app silhouette so the product reads as a
 * WhatsApp-style messenger, but every coordinate below is original artwork authored for
 * this repository — no Meta/WhatsApp image files are bundled or copied.
 */
export function Logo({ size = 32, className, withWordmark }: { size?: number; className?: string; withWordmark?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        role="img"
        aria-label="WhatsApp Messenger logo"
        className="shrink-0"
      >
        <title>WhatsApp Messenger</title>
        {/* speech bubble with a tail on the lower right */}
        <path
          d="M24 4.5C13.23 4.5 4.5 12.9 4.5 23.26c0 5.15 2.2 9.8 5.76 13.14L8.4 43.5l7.36-3.13a20.2 20.2 0 0 0 8.24 1.72C34.77 42.09 43.5 33.69 43.5 23.26 43.5 12.9 34.77 4.5 24 4.5Z"
          fill="var(--primary)"
        />
        {/* handset */}
        <path
          d="M18.62 15.5h-2.6c-1.16 0-2.1.98-2.04 2.17.53 10.03 8.07 17.62 18.1 18.16 1.19.06 2.17-.88 2.17-2.05v-2.6c0-.92-.6-1.73-1.47-2.01l-3.2-1.02c-.77-.25-1.61-.02-2.16.58l-1.06 1.16a14.9 14.9 0 0 1-6.5-6.5l1.16-1.06c.6-.55.83-1.39.58-2.16l-1.02-3.2c-.28-.87-1.09-1.47-2.01-1.47Z"
          fill="var(--primary-contrast)"
        />
      </svg>
      {withWordmark ? (
        <span className="text-[15px] font-medium tracking-tight text-[var(--text)]">WhatsApp Messenger</span>
      ) : null}
    </span>
  )
}
