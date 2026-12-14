import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '@/lib/env'
import { logger } from '@/lib/api/logger'

/**
 * Pluggable delivery for verification codes and recovery links.
 * Dev/test writes to var/outbox so flows are exercised end-to-end without an external provider.
 * Production requires MAIL_DRIVER=smtp (SMTP_URL) or a real provider integration.
 */
export type DeliveryInput = {
  channel: 'email' | 'phone'
  target: string | null
  code: string
  purpose: string
}

export async function sendVerificationCode(input: DeliveryInput) {
  const log = logger.child({ component: 'notify', channel: input.channel })
  if (env.MAIL_DRIVER === 'outbox' || !env.SMTP_URL) {
    if (env.NODE_ENV === 'production') {
      log.warn('no mail provider configured; verification code was not delivered externally')
    }
    const dir = path.join(process.cwd(), 'var', 'outbox')
    await fs.mkdir(dir, { recursive: true })
    const file = path.join(dir, `${Date.now()}-${input.purpose}-${input.channel}.txt`)
    await fs.writeFile(
      file,
      `To: ${input.target ?? 'n/a'}\nPurpose: ${input.purpose}\nCode: ${input.code}\nCreated: ${new Date().toISOString()}\n`,
      'utf8',
    )
    log.info('verification code written to dev outbox', { file: path.basename(file) })
    return { delivered: false as const, outbox: file }
  }
  // SMTP delivery is intentionally not implemented with a third-party client in this build;
  // we surface it as a configuration error rather than pretending to send.
  throw new Error('SMTP delivery is not configured in this build; set MAIL_DRIVER=outbox or integrate a provider')
}
