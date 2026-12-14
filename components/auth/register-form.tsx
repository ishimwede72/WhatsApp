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

const schema = z
  .object({
    name: z.string().trim().min(2, 'Tell us your name').max(60),
    email: z.string().trim().email('Enter a valid email').or(z.literal('')),
    phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, 'Enter a valid phone number').or(z.literal('')),
    password: z.string().min(10, 'Use at least 10 characters'),
    confirm: z.string(),
    acceptTerms: z.boolean(),
  })
  .refine((v) => Boolean(v.email) || Boolean(v.phone), { message: 'Email or phone is required', path: ['email'] })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] })
  .refine((v) => v.acceptTerms, { message: 'Accept the terms to continue', path: ['acceptTerms'] })

type FormValues = z.infer<typeof schema>

export function RegisterForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirm: '', acceptTerms: false },
  })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    try {
      await api.post('/api/auth/register', {
        name: values.name,
        email: values.email || undefined,
        phone: values.phone || undefined,
        password: values.password,
        acceptTerms: values.acceptTerms,
      })
      await setupSocketSync()
      router.replace('/auth/verify')
      router.refresh()
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.fields) {
          for (const [key, message] of Object.entries(error.fields)) {
            if (['name', 'email', 'phone', 'password'].includes(key)) {
              setError(key as keyof FormValues, { message })
            }
          }
        }
        setFormError(error.message)
      } else setFormError('Could not create the account')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight">Create your account</h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
          You need an email address or a phone number — not both.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Display name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" autoFocus placeholder="Amina Uwase" {...register('name')} invalid={Boolean(errors.name)} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="email" error={errors.email?.message} hint="optional if phone">
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} invalid={Boolean(errors.email)} />
          </FormField>
          <FormField label="Phone" htmlFor="phone" error={errors.phone?.message} hint="optional">
            <Input id="phone" autoComplete="tel" placeholder="+250 780 000 000" {...register('phone')} invalid={Boolean(errors.phone)} />
          </FormField>
        </div>
        <FormField label="Password" htmlFor="password" error={errors.password?.message} hint="min. 10 characters">
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password" {...register('password')} invalid={Boolean(errors.password)} />
        </FormField>
        <FormField label="Confirm password" htmlFor="confirm" error={errors.confirm?.message}>
          <PasswordInput id="confirm" autoComplete="new-password" placeholder="Repeat the password" {...register('confirm')} invalid={Boolean(errors.confirm)} />
        </FormField>
        <div>
          <label className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
            <Checkbox className="mt-0.5" {...register('acceptTerms')} />
            <span>
              I accept the acceptable-use rules and understand this is an independent demo environment with fictional
              data.
            </span>
          </label>
          {errors.acceptTerms ? <p className="mt-1 text-[12px] text-[var(--error)]">{errors.acceptTerms.message}</p> : null}
        </div>

        {formError ? (
          <p role="alert" className="rounded-[var(--radius-md)] border border-[var(--error)]/30 bg-[var(--error)]/10 px-3 py-2 text-[12.5px] text-[var(--error)]">
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="text-center text-[13px] text-[var(--text-secondary)]">
        Already registered?{' '}
        <Link href="/auth/login" className="font-medium text-[var(--primary)] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
