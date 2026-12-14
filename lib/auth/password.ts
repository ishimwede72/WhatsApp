import { hash, verify } from '@node-rs/argon2'
import { badRequest } from '@/lib/api/errors'

// Argon2id defaults from @node-rs/argon2 are already OWASP-aligned (m=19456KiB, t=2, p=1).
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const

export function hashPassword(password: string) {
  return hash(password, OPTIONS)
}

export function verifyPassword(hashValue: string | null | undefined, password: string) {
  if (!hashValue) return Promise.resolve(false)
  return verify(hashValue, password).catch(() => false)
}

const COMMON = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', 'qwertyui', 'qwerty123',
  'iloveyou', 'admin123', 'letmein1', 'welcome1', 'abc12345', '11111111', 'whatsapp1',
])

export function validatePasswordStrength(password: string, identifiers: string[] = []) {
  const problems: string[] = []
  if (password.length < 10) problems.push('Use at least 10 characters')
  if (!/[a-zA-Z]/.test(password)) problems.push('Include a letter')
  if (!/[0-9]/.test(password)) problems.push('Include a number')
  const lowered = password.toLowerCase()
  if (COMMON.has(lowered)) problems.push('This password is too common')
  for (const id of identifiers) {
    if (id && lowered.includes(id.toLowerCase())) problems.push('Do not use your name or email in the password')
  }
  if (problems.length) throw badRequest('Password is not strong enough', { password: problems.join('. ') })
}
