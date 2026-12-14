import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor } from '@/lib/utils/cursor'
import { formatBytes, initials, previewFor, truncate } from '@/lib/utils/format'
import { directKey, numericCode, opaqueToken, safeEqual, shortCode } from '@/lib/utils/ids'
import { formatCallDuration, formatDuration, relativeTime } from '@/lib/utils/time'
import { cn } from '@/lib/utils/cn'

describe('cursor', () => {
  it('round-trips a timestamp and id', () => {
    const at = new Date('2026-01-02T03:04:05.000Z')
    const decoded = decodeCursor(encodeCursor(at, 'abc'))
    expect(decoded).toEqual({ at: at.toISOString(), id: 'abc' })
  })

  it('rejects malformed cursors instead of throwing', () => {
    expect(decodeCursor('not-a-cursor')).toBeNull()
    expect(decodeCursor(null)).toBeNull()
    expect(decodeCursor(Buffer.from('nope|id').toString('base64url'))).toBeNull()
  })
})

describe('format helpers', () => {
  it('formats bytes across units', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1024)).toBe('1.0 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.0 MB')
  })

  it('derives initials from names', () => {
    expect(initials('Amina Uwase')).toBe('AU')
    expect(initials('kwame')).toBe('K')
    expect(initials('  Nadia  Mutesi  ')).toBe('NM')
  })

  it('truncates long text with an ellipsis', () => {
    expect(truncate('hello', 10)).toBe('hello')
    expect(truncate('hello world', 8)).toBe('hello w…')
    expect(truncate(null)).toBe('')
  })

  it('builds inbox previews per message type', () => {
    expect(previewFor('text', 'hi there')).toBe('hi there')
    expect(previewFor('image', null)).toMatch(/photo/i)
    expect(previewFor('document', null, 'invoice.pdf')).toContain('invoice.pdf')
    expect(previewFor('voice', null)).toMatch(/voice/i)
  })
})

describe('ids', () => {
  it('produces tokens of the expected shape', () => {
    expect(shortCode(8)).toHaveLength(8)
    expect(numericCode(6)).toMatch(/^\d{6}$/)
    expect(opaqueToken(32).length).toBeGreaterThan(20)
  })

  it('orders direct keys deterministically', () => {
    expect(directKey('b', 'a')).toBe(directKey('a', 'b'))
  })

  it('compares secrets in constant time without leaking length errors', () => {
    expect(safeEqual('abcd', 'abcd')).toBe(true)
    expect(safeEqual('abcd', 'abce')).toBe(false)
    expect(safeEqual('abcd', 'abc')).toBe(false)
  })
})

describe('time', () => {
  it('describes relative time in human units', () => {
    const now = new Date('2026-05-01T12:00:00Z')
    expect(relativeTime(new Date('2026-05-01T11:59:40Z'), now)).toBe('now')
    expect(relativeTime(new Date('2026-05-01T11:30:00Z'), now)).toBe('30m')
    expect(relativeTime(new Date('2026-05-01T09:00:00Z'), now)).toBe('3h')
    expect(relativeTime(new Date('2026-04-29T12:00:00Z'), now)).toBe('2d')
    expect(relativeTime(new Date('2026-04-20T12:00:00Z'), now)).toMatch(/Apr/)
  })

  it('formats call durations', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(3661)).toBe('1:01:01')
    expect(formatCallDuration(null)).toBe('—')
  })
})

describe('cn', () => {
  it('merges conditional classes', () => {
    expect(cn('a', false && 'b', ['c', null], 'd')).toBe('a c d')
  })
})
