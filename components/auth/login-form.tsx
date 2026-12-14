'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Checkbox, FormField, Input, PasswordInput } from '@/components/ui/input'
import { api, ApiClientError } from '@/lib/api/client'
import { setupSocketSync } from '@/lib/realtime/client-sync'

const schema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or phone number'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean(),
})
type FormValues = z.infer<typeof schema>

export function LoginForm({ nextPath, expired }: { nextPath: string; expired?: boolean }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { identifier: '', password: '', remember: true } })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      const { data } = await api.post<{ twoStep?: boolean; challengeId?: string }>('/api/auth/login', values)
      if (data?.twoStep && data.challengeId) {
        setChallenge(data.challengeId)
        return
      }
      await setupSocketSync()
      router.replace(nextPath)
      router.refresh()
    } catch (error) {
      const message = error instanceof ApiClientError && error.status === 423 ? null : (error as Error).message
      if (message) setFormError(message)
    }
  }

  async function submitTwoStep() {
    if (!challenge) return
    setFormError(null)
    try {
      const { data } = await api.post<{ twoStep?: boolean; challengeId?: string }>('/api/auth/two-step', { challengeId: challenge, code })
      void data
      await setupSocketSync()
      router.replace(nextPath)
      router.refresh()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Verification failed')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
          Use the email address or phone number on your account.
        </p>
      </div>

      {expired ? (
        <p className="rounded-[var(--radius-md)] border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3 py-2 text-[12.5px] text-[var(--warning)]">
          Your session expired. Sign in again to continue.
        </p>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Email or phone" htmlFor="identifier" error={errors.identifier?.message}>
          <Input id="identifier" autoComplete="username" autoFocus placeholder="you@example.com" {...register('identifier')} invalid={Boolean(errors.identifier)} />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" placeholder="Your password" {...register('password')} invalid={Boolean(errors.password)} />
        </FormField>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
            <Checkbox {...register('remember')} /> Remember this device
          </label>
          <Link href="/auth/forgot-password" className="text-[13px] font-medium text-[var(--primary)] hover:underline">
            Forgot password?
          </Link>
        </div>

        {formError ? (
          <p role="alert" className="rounded-[var(--radius-md)] border border-[var(--error)]/30 bg-[var(--error)]/10 px-3 py-2 text-[12.5px] text-[var(--error)]">
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      {challenge ? (
        <div className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div>
            <h2 className="text-[14px] font-semibold">Two-step verification</h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">Enter your 6-digit PIN to finish signing in.</p>
          </div>
          <Input
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••••"
            aria-label="Six digit PIN"
            className="text-center text-[18px] tracking-[0.4em]"
          />
          <Button className="w-full" onClick={submitTwoStep} disabled={code.length !== 6}>
            Verify and continue
          </Button>
        </div>
      ) : null}

      <p className="text-center text-[13px] text-[var(--text-secondary)]">
        New here?{' '}
        <Link href="/auth/register" className="font-medium text-[var(--primary)] hover:underline">
          Create an account
        </Link>
      </p>

      <p className="rounded-[var(--radius-md)] border border-[var(--divider)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--muted)]">
        Demo account: <code className="font-medium">amina@oryxchat.dev</code> · <code className="font-medium">OryxDemo!234</code>
      </p>
    </div>
  )
}
