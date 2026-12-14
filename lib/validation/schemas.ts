import { z } from 'zod'

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, 'Enter a valid phone number')
  .transform((v) => v.replace(/[^0-9+]/g, ''))

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address')
export const phoneSchema = phone

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Name is too short').max(60),
    email: emailSchema.optional().or(z.literal('')),
    phone: phoneSchema.optional().or(z.literal('')),
    password: z.string().min(10, 'Use at least 10 characters').max(200),
    acceptTerms: z.boolean(),
  })
  .refine((v) => Boolean(v.email) || Boolean(v.phone), { message: 'Email or phone is required', path: ['email'] })
  .refine((v) => v.acceptTerms, { message: 'Accept the terms to continue', path: ['acceptTerms'] })

export const signInSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or phone'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean().optional().default(false),
})

export const verifySchema = z.object({
  purpose: z.enum(['verify_email', 'verify_phone', 'change_contact']),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
})

export const twoStepSchema = z.object({
  challengeId: z.string().min(10),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
})

export const recoverSchema = z.object({
  identifier: z.string().trim().min(3),
  code: z.string().regex(/^\d{6}$/).optional(),
  password: z.string().min(10).max(200).optional(),
})

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  about: z.string().trim().max(139).optional(),
  avatarMediaId: z.string().uuid().nullable().optional(),
})

export const contactSchema = z.object({
  contactUserId: z.string().uuid(),
  name: z.string().trim().min(1).max(60),
  isFavorite: z.boolean().optional(),
})

export const createConversationSchema = z.object({
  type: z.enum(['direct', 'group']),
  participantIds: z.array(z.string().uuid()).min(1, 'Choose at least one person').max(500),
  title: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional(),
})

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  clientNonce: z.string().min(8).max(64),
  type: z.enum(['text', 'image', 'video', 'audio', 'voice', 'document', 'sticker', 'location', 'contact']).default('text'),
  content: z.string().max(8000).optional(),
  replyToId: z.string().uuid().optional(),
  attachmentIds: z.array(z.string().uuid()).max(10).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const editMessageSchema = z.object({ content: z.string().trim().min(1).max(8000) })
export const reactSchema = z.object({ emoji: z.string().min(1).max(16) })
export const forwardSchema = z.object({ conversationIds: z.array(z.string().uuid()).min(1).max(10) })
export const messageQuerySchema = z.object({
  conversationId: z.string().uuid(),
  before: z.string().optional(),
  after: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
})

export const groupCreateSchema = z.object({
  name: z.string().trim().min(1, 'Group name is required').max(80),
  description: z.string().trim().max(500).optional(),
  participantIds: z.array(z.string().uuid()).min(1, 'Add at least one member').max(1024),
})

export const statusCreateSchema = z.object({
  type: z.enum(['text', 'image', 'video']),
  content: z.string().trim().max(700).optional(),
  caption: z.string().trim().max(300).optional(),
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  mediaId: z.string().uuid().optional(),
  privacy: z.enum(['contacts', 'contacts_except', 'selected', 'everyone']).default('contacts'),
  audience: z.array(z.string().uuid()).max(500).optional(),
})

export const channelCreateSchema = z.object({
  name: z.string().trim().min(2).max(60),
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/, 'Lowercase letters, numbers and _ only'),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().max(40).default('general'),
})

export const channelUpdateSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().max(40).optional(),
  avatarMediaId: z.string().uuid().nullable().optional(),
})

export const channelPostSchema = z.object({
  type: z.enum(['text', 'image', 'video', 'document', 'poll']).default('text'),
  content: z.string().trim().max(4000).optional(),
  mediaId: z.string().uuid().optional(),
  poll: z.object({ question: z.string().min(2).max(200), options: z.array(z.string().min(1).max(80)).min(2).max(6) }).optional(),
})

export const communityCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(1000).optional(),
  isPublic: z.boolean().default(true),
})

export const callStartSchema = z.object({
  conversationId: z.string().uuid().optional(),
  participantIds: z.array(z.string().uuid()).max(4).optional(),
  type: z.enum(['voice', 'video']),
  linkCode: z.string().optional(),
})

export const settingsPrivacySchema = z.object({
  lastSeen: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  online: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  profilePhoto: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  about: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  status: z.enum(['everyone', 'contacts', 'contacts_except', 'selected']).optional(),
  readReceipts: z.boolean().optional(),
  groups: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  calls: z.enum(['everyone', 'contacts', 'nobody']).optional(),
  disappearingDefault: z.coerce.number().int().min(0).max(7_776_000).nullable().optional(),
})

export const settingsAppearanceSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  density: z.enum(['comfortable', 'compact']).optional(),
  locale: z.string().min(2).max(10).optional(),
  fontScale: z.coerce.number().min(0.85).max(1.3).optional(),
  reducedMotion: z.boolean().optional(),
  sendOnEnter: z.boolean().optional(),
  mediaAutodownload: z.record(z.string(), z.boolean()).optional(),
})

export const settingsNotificationsSchema = z.object({
  messageSound: z.boolean().optional(),
  callSound: z.boolean().optional(),
  desktopEnabled: z.boolean().optional(),
  previews: z.enum(['full', 'sender', 'none']).optional(),
  groupMentionsOnly: z.boolean().optional(),
})

export const searchSchema = z.object({
  q: z.string().trim().min(1, 'Type something to search').max(200),
  type: z.enum(['all', 'messages', 'contacts', 'groups', 'channels', 'communities', 'media']).default('all'),
  conversationId: z.string().uuid().optional(),
  senderId: z.string().uuid().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export const deviceLinkSchema = z.object({ code: z.string().trim().min(6).max(12) })

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(10).max(200),
})

export const twoStepEnableSchema = z.object({
  pin: z.string().regex(/^\d{6}$/, 'Use exactly 6 digits'),
  recoveryEmail: emailSchema.optional(),
})

export const twoStepDisableSchema = z.object({ pin: z.string().regex(/^\d{6}$/) })

export const profileNameSchema = z.object({ name: z.string().trim().min(2).max(60) })
export const aboutSchema = z.object({ about: z.string().trim().max(139) })

export const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
  priceCents: z.coerce.number().int().min(0).max(100_000_000),
  currency: z.string().length(3).default('USD'),
  categoryId: z.string().uuid().nullable().optional(),
  isAvailable: z.boolean().optional(),
})

export const businessProfileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().max(60).optional(),
  description: z.string().trim().max(1000).optional(),
  address: z.string().trim().max(200).optional(),
  website: z.string().trim().url('Enter a valid URL').optional().or(z.literal('')),
  email: emailSchema.optional().or(z.literal('')),
  phone: phoneSchema.optional().or(z.literal('')),
})

export const scheduleMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().trim().min(1).max(8000),
  scheduledFor: z.string().datetime(),
})

export const pollVoteSchema = z.object({ optionIndex: z.coerce.number().int().min(0).max(20) })

export const rsvpSchema = z.object({ response: z.enum(['going', 'maybe', 'declined']) })

export const eventSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional(),
  location: z.string().trim().max(200).optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().optional(),
})

export const reportSchema = z.object({
  targetType: z.enum(['user', 'message', 'group', 'channel', 'community', 'status']),
  targetId: z.string().uuid().optional(),
  reason: z.string().trim().min(3).max(200),
  details: z.string().trim().max(2000).optional(),
})

export const aiMessageSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(4000),
})

export const muteSchema = z.object({ hours: z.coerce.number().int().min(0).max(24 * 365).default(8) })

export const inviteSchema = z.object({ userIds: z.array(z.string().uuid()).min(1).max(50) })

export const paginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
})

export const pollCreateSchema = z.object({
  question: z.string().trim().min(3).max(200),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(6),
})
