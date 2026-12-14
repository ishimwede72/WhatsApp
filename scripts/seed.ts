/**
 * Deterministic demo data. All people, messages and media are fictional.
 * Idempotent: re-running replaces the demo accounts (matched by email).
 */
import { pool, query, withTransaction } from '@/lib/db'
import { hashPassword } from '@/lib/auth/password'
import { directKey } from '@/lib/utils/ids'
import { env } from '@/lib/env'

const PASSWORD = 'OryxDemo!234'

type DemoUser = { name: string; email: string; phone: string; about: string }

const PEOPLE: DemoUser[] = [
  { name: 'Amina Uwase', email: 'amina@oryxchat.dev', phone: '+250780000001', about: 'Product designer · Kigali' },
  { name: 'Kwame Mensah', email: 'kwame@oryxchat.dev', phone: '+233200000002', about: 'Backend engineer' },
  { name: 'Leila Haddad', email: 'leila@oryxchat.dev', phone: '+212600000003', about: 'Runs the Studio Notes channel' },
  { name: 'Tomas Rivera', email: 'tomas@oryxchat.dev', phone: '+34600000004', about: 'Community organiser' },
  { name: 'Nadia Okafor', email: 'nadia@oryxchat.dev', phone: '+234800000005', about: 'Illustrator · open to commissions' },
  { name: 'Yusuf Kimani', email: 'yusuf@oryxchat.dev', phone: '+254700000006', about: 'Coffee, cameras, code' },
]

async function upsertUser(person: DemoUser, passwordHash: string) {
  return withTransaction(async (client) => {
    const existing = await client.query<{ id: string }>(`select id from users where lower(email) = lower($1)`, [person.email])
    if (existing.rows[0]) {
      await client.query('delete from users where id = $1', [existing.rows[0].id])
    }
    const inserted = await client.query<{ id: string }>(
      `insert into users (name, email, phone, password_hash, about, onboarded_at, presence)
       values ($1,$2,$3,$4,$5, now(), 'offline') returning id`,
      [person.name, person.email, person.phone, passwordHash, person.about],
    )
    const id = inserted.rows[0]!.id
    await client.query('insert into user_profiles (user_id) values ($1)', [id])
    await client.query('insert into privacy_settings (user_id) values ($1)', [id])
    await client.query('insert into security_settings (user_id) values ($1)', [id])
    await client.query('insert into user_preferences (user_id) values ($1)', [id])
    await client.query(
      `insert into verification_tokens (user_id, purpose, channel, target, expires_at, consumed_at) values ($1,'verify_email','email',$2, now(), now())`,
      [id, person.email],
    )
    return id
  })
}

async function main() {
  if (env.NODE_ENV === 'production' && !env.ALLOW_PROD_SEED) {
    console.error('[seed] refusing to seed production without ALLOW_PROD_SEED=true')
    process.exit(1)
  }
  console.log('[seed] hashing password (argon2id)…')
  const passwordHash = await hashPassword(PASSWORD)
  const ids: Record<string, string> = {}
  for (const person of PEOPLE) {
    ids[person.email] = await upsertUser(person, passwordHash)
    console.log(`[seed] user ${person.email}`)
  }
  const amina = ids['amina@oryxchat.dev']!
  const kwame = ids['kwame@oryxchat.dev']!
  const leila = ids['leila@oryxchat.dev']!
  const tomas = ids['tomas@oryxchat.dev']!
  const nadia = ids['nadia@oryxchat.dev']!
  const yusuf = ids['yusuf@oryxchat.dev']!

  // Contacts for the primary demo account (and reciprocals so chats feel real).
  const pairs: [string, string, string][] = [
    [amina, kwame, 'Kwame Mensah'],
    [amina, leila, 'Leila Haddad'],
    [amina, tomas, 'Tomas Rivera'],
    [amina, nadia, 'Nadia Okafor'],
    [amina, yusuf, 'Yusuf Kimani'],
    [kwame, amina, 'Amina Uwase'],
    [leila, amina, 'Amina Uwase'],
    [tomas, amina, 'Amina Uwase'],
  ]
  for (const [owner, contact, name] of pairs) {
    await query(
      `insert into contacts (owner_id, contact_user_id, name, is_favorite) values ($1,$2,$3,$4)
       on conflict (owner_id, contact_user_id) do update set name = excluded.name`,
      [owner, contact, name, contact === leila],
    )
  }

  async function direct(a: string, b: string, messages: [string, string][], minutesAgoStart: number) {
    const key = directKey(a, b)
    await query(`delete from conversations where direct_key = $1`, [key])
    const conv = await query<{ id: string }>(
      `insert into conversations (type, direct_key, created_by) values ('direct', $1, $2) returning id`,
      [key, a],
    )
    const conversationId = conv.rows[0]!.id
    await query(`insert into conversation_participants (conversation_id, user_id) values ($1,$2),($1,$3)`, [
      conversationId,
      a,
      b,
    ])
    let offset = messages.length * 7 + minutesAgoStart
    let last = ''
    for (const [sender, content] of messages) {
      const senderId = sender === 'a' ? a : b
      await query(
        `insert into messages (conversation_id, sender_id, type, content, created_at)
         values ($1,$2,'text',$3, now() - ($4 || ' minutes')::interval)`,
        [conversationId, senderId, content, offset],
      )
      last = content
      offset -= 7
    }
    await query(`update conversations set last_message_at = now() - ($2 || ' minutes')::interval, last_message_preview = $3 where id = $1`, [
      conversationId,
      Math.max(offset + 7, 1),
      last.slice(0, 120),
    ])
    return conversationId
  }

  const chatKwame = await direct(amina, kwame, [
    ['a', 'Morning! Did the staging deploy finish?'],
    ['b', 'Yes — metrics are green since 07:10.'],
    ['a', 'Great. I pushed the new sidebar spacing, can you take a look?'],
    ['b', 'Looking now. The 64px rail feels right on 1440.'],
    ['a', 'Perfect. I will also send the design tokens doc.'],
  ], 40)

  await direct(amina, leila, [
    ['b', 'The channel banner artwork is ready 🎨'],
    ['a', 'Love it. Can we try the teal variant for dark mode?'],
    ['b', 'Sure, I will export both tonight.'],
  ], 180)

  await direct(amina, nadia, [
    ['b', 'Sending the illustration pack in a moment.'],
    ['a', 'Thank you! The empty-state art made a huge difference.'],
  ], 600)

  await direct(amina, yusuf, [
    ['a', 'Are you joining the community call on Thursday?'],
    ['b', 'Yes, I will bring the coffee notes ☕'],
  ], 1500)

  // Group conversation
  const groupConv = await query<{ id: string }>(
    `insert into conversations (type, title, description, created_by, last_message_at)
     values ('group','Design Guild','Weekly critique + shared references',$1, now() - interval '90 minutes') returning id`,
    [amina],
  )
  const groupConversationId = groupConv.rows[0]!.id
  const groupRow = await query<{ id: string }>(
    `insert into groups (conversation_id, name, description, owner_id, invite_code)
     values ($1,'Design Guild','Weekly critique + shared references',$2,'designguild') returning id`,
    [groupConversationId, amina],
  )
  const groupId = groupRow.rows[0]!.id
  for (const member of [
    [amina, 'owner'],
    [leila, 'admin'],
    [nadia, 'member'],
    [kwame, 'member'],
  ] as const) {
    await query(`insert into conversation_participants (conversation_id, user_id, role) values ($1,$2,$3)`, [
      groupConversationId,
      member[0],
      member[1],
    ])
    await query(`insert into group_members (group_id, user_id, role) values ($1,$2,$3)`, [groupId, member[0], member[1]])
  }
  const groupMessages: [string, string][] = [
    [leila, 'Uploaded the new icon set for review.'],
    [nadia, 'The 24px grid finally lines up with the rail.'],
    [kwame, 'Nice. Can we ship this in the next release?'],
    [amina, 'Yes — I will add it to the changelog.'],
  ]
  let groupOffset = 200
  for (const [sender, content] of groupMessages) {
    await query(
      `insert into messages (conversation_id, sender_id, type, content, created_at)
       values ($1,$2,'text',$3, now() - ($4 || ' minutes')::interval)`,
      [groupConversationId, sender, content, groupOffset],
    )
    groupOffset -= 25
  }
  await query(`update conversations set last_message_preview = $2 where id = $1`, [groupConversationId, groupMessages.at(-1)![1]])

  // Status updates
  for (const [userId, text] of [
    [leila, 'Sketching in the sun ☀️'],
    [nadia, 'New brushes, new ideas.'],
    [amina, 'Shipping day.'],
  ] as const) {
    await query(`insert into statuses (user_id, type, content, background) values ($1,'text',$2,'#0E7A5F')`, [userId, text])
  }

  // Channels
  const channel = await query<{ id: string }>(
    `insert into channels (owner_id, name, handle, description, category, is_verified)
     values ($1,'Studio Notes','studionotes','Weekly notes on design systems, type and craft.','design',true) returning id`,
    [leila],
  )
  const channelId = channel.rows[0]!.id
  await query(`insert into channel_followers (channel_id, user_id) values ($1,$2)`, [channelId, amina])
  await query(`insert into channel_followers (channel_id, user_id) values ($1,$2)`, [channelId, kwame])
  for (const [author, content, minutes] of [
    [leila, 'Issue 41: why 4px grids still win. Full notes in the thread.', 300],
    [leila, 'Reminder: tokens are contracts, not suggestions.', 1200],
  ] as const) {
    await query(
      `insert into channel_updates (channel_id, author_id, type, content, created_at)
       values ($1,$2,'text',$3, now() - ($4 || ' minutes')::interval)`,
      [channelId, author, content, minutes],
    )
  }

  // Community
  const community = await query<{ id: string }>(
    `insert into communities (name, description, owner_id) values ('Nairobi Makers','Hardware + software builders meeting weekly.',$1) returning id`,
    [tomas],
  )
  const communityId = community.rows[0]!.id
  await query(`insert into community_members (community_id, user_id, role) values ($1,$2,'owner')`, [communityId, tomas])
  await query(`insert into community_members (community_id, user_id) values ($1,$2)`, [communityId, amina])
  await query(`insert into community_groups (community_id, group_id) values ($1,$2)`, [communityId, groupId])
  void groupConversationId
  await query(
    `insert into community_announcements (community_id, author_id, content) values ($1,$2,'Welcome! Thursday demos start at 18:00.')`,
    [communityId, tomas],
  )

  // Call history
  await query(
    `insert into calls (conversation_id, initiator_id, type, status, started_at, answered_at, ended_at, duration_seconds)
     values ($1,$2,'voice','ended', now() - interval '3 hours', now() - interval '3 hours', now() - interval '2 hours 47 minutes', 780)`,
    [chatKwame, amina],
  )
  await query(`insert into calls (initiator_id, type, status, started_at, ended_at) values ($1,'video','missed', now() - interval '1 day', now() - interval '1 day')`, [kwame])

  // Notifications
  await query(
    `insert into notifications (user_id, type, title, body, data) values
      ($1,'message','Kwame Mensah','The 64px rail feels right on 1440.', jsonb_build_object('conversationId', $2::text)),
      ($1,'channel','Studio Notes','New update from a channel you follow', '{}')`,
    [amina, chatKwame],
  )

  console.log('[seed] done')
  console.log(`[seed] sign in as amina@oryxchat.dev / ${PASSWORD}`)
  await pool.end()
}

main().catch(async (error) => {
  console.error('[seed] failed', error)
  await pool.end()
  process.exit(1)
})
