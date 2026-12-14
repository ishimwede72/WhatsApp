import { env } from '@/lib/env'

type Level = 'debug' | 'info' | 'warn' | 'error'
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 }
const REDACT = /(password|token|secret|authorization|cookie|code|pin|credential)/i

function scrub(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[depth]'
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => scrub(v, depth + 1))
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = REDACT.test(k) ? '[redacted]' : scrub(v, depth + 1)
    }
    return out
  }
  return value
}

function emit(level: Level, message: string, context?: Record<string, unknown>) {
  if (ORDER[level] < ORDER[env.LOG_LEVEL]) return
  const line = {
    ts: new Date().toISOString(),
    level,
    msg: message,
    ...(context ? (scrub(context) as Record<string, unknown>) : {}),
  }
  const text = JSON.stringify(line)
  if (level === 'error') console.error(text)
  else if (level === 'warn') console.warn(text)
  else console.log(text)
}

export const logger = {
  debug: (msg: string, ctx?: Record<string, unknown>) => emit('debug', msg, ctx),
  info: (msg: string, ctx?: Record<string, unknown>) => emit('info', msg, ctx),
  warn: (msg: string, ctx?: Record<string, unknown>) => emit('warn', msg, ctx),
  error: (msg: string, ctx?: Record<string, unknown>) => emit('error', msg, ctx),
  child: (bindings: Record<string, unknown>) => ({
    debug: (msg: string, ctx?: Record<string, unknown>) => emit('debug', msg, { ...bindings, ...ctx }),
    info: (msg: string, ctx?: Record<string, unknown>) => emit('info', msg, { ...bindings, ...ctx }),
    warn: (msg: string, ctx?: Record<string, unknown>) => emit('warn', msg, { ...bindings, ...ctx }),
    error: (msg: string, ctx?: Record<string, unknown>) => emit('error', msg, { ...bindings, ...ctx }),
  }),
}
