import { describe, expect, it } from 'vitest'
import {
  businessProfileSchema,
  channelCreateSchema,
  channelPostSchema,
  createConversationSchema,
  deviceLinkSchema,
  editMessageSchema,
  emailSchema,
  muteSchema,
  pollVoteSchema,
  productSchema,
  reportSchema,
  scheduleMessageSchema,
  sendMessageSchema,
  settingsAppearanceSchema,
  settingsNotificationsSchema,
  settingsPrivacySchema,
  signInSchema,
  signUpSchema,
  twoStepDisableSchema,
  twoStepEnableSchema,
  verifySchema,
} from '@/lib/validation/schemas'

const uuid = '9bde2d7b-93a5-4d30-b517-83f109f74a3a'

describe('auth schemas', () => {
  it('normalises email addresses', () => {
    expect(emailSchema.parse('  Amina@Example.COM ')).toBe('amina@example.com')
    expect(() => emailSchema.parse('not-an-email')).toThrow()
  })

  it('requires a strong enough password and a contact channel on sign-up', () => {
    const base = { name: 'Amina Uwase', email: 'a@example.com', password: 'OryxDemo!234', acceptTerms: true }
    expect(signUpSchema.safeParse(base).success).toBe(true)
    expect(signUpSchema.safeParse({ ...base, password: 'short' }).success).toBe(false)
    expect(signUpSchema.safeParse({ ...base, acceptTerms: false }).success).toBe(false)
    expect(signUpSchema.safeParse({ ...base, email: '' }).success).toBe(false)
  })

  it('accepts an email or phone identifier on sign-in', () => {
    expect(signInSchema.safeParse({ identifier: 'amina@example.com', password: 'secret123' }).success).toBe(true)
    expect(signInSchema.safeParse({ identifier: '+250788000000', password: 'secret123' }).success).toBe(true)
    expect(signInSchema.safeParse({ identifier: 'x', password: '' }).success).toBe(false)
  })

  it('validates six-digit codes and two-step PINs', () => {
    expect(verifySchema.safeParse({ purpose: 'verify_email', code: '123456' }).success).toBe(true)
    expect(verifySchema.safeParse({ purpose: 'verify_email', code: '12' }).success).toBe(false)
    expect(verifySchema.safeParse({ purpose: 'other', code: '123456' }).success).toBe(false)
    expect(twoStepEnableSchema.safeParse({ pin: '123456' }).success).toBe(true)
    expect(twoStepDisableSchema.safeParse({ pin: '12345' }).success).toBe(false)
  })
})

describe('messaging schemas', () => {
  it('requires a conversation, a client nonce and caps message length', () => {
    expect(sendMessageSchema.safeParse({ conversationId: uuid, clientNonce: 'nonce-12345', content: 'hello' }).success).toBe(true)
    expect(sendMessageSchema.safeParse({ clientNonce: 'nonce-12345', content: 'hello' }).success).toBe(false)
    expect(sendMessageSchema.safeParse({ conversationId: uuid, content: 'hello' }).success).toBe(false)
    expect(sendMessageSchema.safeParse({ conversationId: uuid, clientNonce: 'nonce-12345', content: 'x'.repeat(8001) }).success).toBe(false)
  })

  it('rejects empty edits', () => {
    expect(editMessageSchema.safeParse({ content: 'edited' }).success).toBe(true)
    expect(editMessageSchema.safeParse({ content: '  ' }).success).toBe(false)
  })

  it('validates conversation creation', () => {
    expect(createConversationSchema.safeParse({ type: 'direct', participantIds: [uuid] }).success).toBe(true)
    expect(createConversationSchema.safeParse({ type: 'direct', participantIds: [] }).success).toBe(false)
    expect(createConversationSchema.safeParse({ type: 'nope', participantIds: [uuid] }).success).toBe(false)
  })

  it('validates scheduling timestamps', () => {
    const future = new Date(Date.now() + 60_000).toISOString()
    expect(scheduleMessageSchema.safeParse({ conversationId: uuid, content: 'later', scheduledFor: future }).success).toBe(true)
    expect(scheduleMessageSchema.safeParse({ conversationId: uuid, content: 'later', scheduledFor: 'tomorrow' }).success).toBe(false)
  })

  it('clamps poll answers and mute windows', () => {
    expect(pollVoteSchema.safeParse({ optionIndex: '2' }).success).toBe(true)
    expect(pollVoteSchema.safeParse({ optionIndex: -1 }).success).toBe(false)
    expect(muteSchema.parse({}).hours).toBe(8)
    expect(muteSchema.safeParse({ hours: 99_999 }).success).toBe(false)
  })

  it('requires a report target type and reason', () => {
    expect(reportSchema.safeParse({ targetType: 'user', reason: 'spam' }).success).toBe(true)
    expect(reportSchema.safeParse({ reason: 'spam' }).success).toBe(false)
    expect(reportSchema.safeParse({ targetType: 'user', reason: 'x' }).success).toBe(false)
  })
})

describe('settings schemas', () => {
  it('accepts every privacy audience value', () => {
    for (const value of ['everyone', 'contacts', 'nobody']) {
      expect(settingsPrivacySchema.safeParse({ lastSeen: value }).success).toBe(true)
    }
    expect(settingsPrivacySchema.safeParse({ lastSeen: 'friends' }).success).toBe(false)
  })

  it('bounds the font scale and accepts media auto-download maps', () => {
    expect(settingsAppearanceSchema.safeParse({ fontScale: '1.15' }).success).toBe(true)
    expect(settingsAppearanceSchema.safeParse({ fontScale: 3 }).success).toBe(false)
    expect(settingsAppearanceSchema.safeParse({ mediaAutodownload: { photos: true } }).success).toBe(true)
  })

  it('accepts a null disappearing default and rejects negatives', () => {
    expect(settingsPrivacySchema.safeParse({ disappearingDefault: null }).success).toBe(true)
    expect(settingsPrivacySchema.safeParse({ disappearingDefault: 86400 }).success).toBe(true)
    expect(settingsPrivacySchema.safeParse({ disappearingDefault: -1 }).success).toBe(false)
  })

  it('restricts notification previews to known modes', () => {
    expect(settingsNotificationsSchema.safeParse({ previews: 'sender' }).success).toBe(true)
    expect(settingsNotificationsSchema.safeParse({ previews: 'everything' }).success).toBe(false)
  })
})

describe('business and channel schemas', () => {
  it('validates product prices as integers', () => {
    expect(productSchema.safeParse({ name: 'Mango box', priceCents: 1250, currency: 'USD' }).success).toBe(true)
    expect(productSchema.safeParse({ name: 'Mango box', priceCents: 12.5, currency: 'USD' }).success).toBe(false)
  })

  it('requires a business name and a well-formed website', () => {
    expect(businessProfileSchema.safeParse({ name: 'Oryx Roasters' }).success).toBe(true)
    expect(businessProfileSchema.safeParse({ name: '' }).success).toBe(false)
    expect(businessProfileSchema.safeParse({ name: 'Oryx Roasters', website: 'not-a-url' }).success).toBe(false)
  })

  it('allows text or media channel posts but enforces a poll shape', () => {
    expect(channelPostSchema.safeParse({ type: 'text', content: 'Fresh crop landed' }).success).toBe(true)
    expect(channelPostSchema.safeParse({ type: 'poll', poll: { question: 'Which roast?', options: ['Light', 'Dark'] } }).success).toBe(true)
    expect(channelPostSchema.safeParse({ type: 'poll', poll: { question: 'Which roast?', options: ['Only one'] } }).success).toBe(false)
  })

  it('normalises channel handles', () => {
    const parsed = channelCreateSchema.parse({ name: 'Mara Roasters', handle: 'Mara_Roasters' })
    expect(parsed.handle).toBe('mara_roasters')
    expect(channelCreateSchema.safeParse({ name: 'Mara Roasters', handle: 'No Spaces' }).success).toBe(false)
  })

  it('validates device link codes', () => {
    expect(deviceLinkSchema.safeParse({ code: 'ABCD1234' }).success).toBe(true)
    expect(deviceLinkSchema.safeParse({ code: 'AB' }).success).toBe(false)
  })
})
