import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'

export const newId = () => randomUUID()

const ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789'
export function shortCode(length = 8) {
  const bytes = randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length]
  return out
}

export function opaqueToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url')
}

export function numericCode(digits = 6) {
  const max = 10 ** digits
  return String(randomBytes(4).readUInt32BE(0) % max).padStart(digits, '0')
}

export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return timingSafeEqual(ba, bb)
}

/** Direct-message key: deterministic ordering prevents duplicate DM rooms. */
export function directKey(a: string, b: string) {
  return [a, b].sort().join(':')
}
