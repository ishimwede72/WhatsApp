'use client'
import * as React from 'react'
import { cn } from '@/lib/utils/cn'
import { Eye, EyeOff } from 'lucide-react'

const base =
  'w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 py-2 text-[14px] text-[var(--text)] ' +
  'placeholder:text-[var(--muted)] transition-colors border-[var(--border)] ' +
  'focus:border-[var(--primary)] focus:outline-none focus-visible:outline-2 ' +
  'disabled:opacity-60 disabled:cursor-not-allowed aria-[invalid=true]:border-[var(--error)]'

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...props },
  ref,
) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cn(base, 'h-10', className)} {...props} />
})

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(base, 'min-h-[92px] resize-y leading-relaxed', className)}
      {...props}
    />
  )
})

export const PasswordInput = React.forwardRef<HTMLInputElement, InputProps>(function PasswordInput(
  { className, ...props },
  ref,
) {
  const [visible, setVisible] = React.useState(false)
  return (
    <div className="relative">
      <Input ref={ref} type={visible ? 'text' : 'password'} className={cn('pr-11', className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-[var(--muted)] hover:text-[var(--text)]"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
})

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(base, 'h-10 pr-8', className)} {...props}>
        {children}
      </select>
    )
  },
)

export function Label({
  children,
  htmlFor,
  hint,
}: {
  children: React.ReactNode
  htmlFor?: string
  hint?: string
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
      {children}
      {hint ? <span className="ml-1 font-normal text-[var(--muted)]">({hint})</span> : null}
    </label>
  )
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null
  return (
    <p className="mt-1 text-[12px] font-medium text-[var(--error)]" role="alert">
      {children}
    </p>
  )
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label?: string
  htmlFor?: string
  error?: string
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <Label htmlFor={htmlFor} hint={hint}>
          {label}
        </Label>
      ) : null}
      {children}
      <FieldError>{error}</FieldError>
    </div>
  )
}

export const Checkbox = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Checkbox({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        type="checkbox"
        className={cn(
          'h-4 w-4 shrink-0 cursor-pointer rounded-[4px] border-[var(--border)] accent-[var(--primary)]',
          className,
        )}
        {...props}
      />
    )
  },
)
