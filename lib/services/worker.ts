import { one, query } from '@/lib/db'
import { logger } from '@/lib/api/logger'
import { createMessage } from '@/lib/services/messages'

let started = false

/**
 * Postgres-backed job loop. Claims due rows with FOR UPDATE SKIP LOCKED so it is safe to run
 * in the web process (JOBS_INLINE=1) or as a separate worker (`npm run worker`).
 */
async function claimJob() {
  return one<{ id: string; type: string; payload: Record<string, unknown>; attempts: number }>(
    `with due as (
       select id from app_jobs
       where status = 'pending' and run_at <= now()
       order by run_at
       limit 1
       for update skip locked
     )
     update app_jobs j set status = 'running', attempts = j.attempts + 1, locked_at = now()
     from due where j.id = due.id
     returning j.id, j.type, j.payload, j.attempts`,
  )
}

async function runJob(job: { id: string; type: string; payload: Record<string, unknown> }) {
  switch (job.type) {
    case 'scheduled_message': {
      const { scheduledMessageId } = job.payload as { scheduledMessageId: string }
      const row = await one<{ id: string; conversation_id: string; sender_id: string; content: string; status: string }>(
        `select id, conversation_id, sender_id, content, status from scheduled_messages where id = $1`,
        [scheduledMessageId],
      )
      if (!row || row.status !== 'scheduled') return
      const { message } = await createMessage({
        conversationId: row.conversation_id,
        senderId: row.sender_id,
        type: 'text',
        content: row.content,
        clientNonce: `sched-${row.id}`,
      })
      await query(`update scheduled_messages set status = 'sent', sent_message_id = $2 where id = $1`, [row.id, message.id])
      const { emitToRoom, participantsOf } = await import('@/lib/realtime/server')
      await emitToRoom(row.conversation_id, 'message:new', { conversationId: row.conversation_id, message })
      void participantsOf
      return
    }
    case 'expire_statuses': {
      await query(`update statuses set deleted_at = now() where expires_at < now() and deleted_at is null`)
      return
    }
    case 'cleanup_sessions': {
      await query(`delete from sessions where expires_at < now() - interval '7 days'`)
      return
    }
    default:
      logger.warn('unknown job type', { type: job.type })
  }
}

async function tick() {
  for (let i = 0; i < 5; i++) {
    const job = await claimJob()
    if (!job) break
    try {
      await runJob(job)
      await query(`update app_jobs set status = 'done', done_at = now() where id = $1`, [job.id])
    } catch (error) {
      const failed = job.attempts + 1 >= 5
      await query(
        `update app_jobs set status = $2, last_error = $3, run_at = now() + interval '1 minute' * $4 where id = $1`,
        [job.id, failed ? 'failed' : 'pending', (error as Error).message, job.attempts + 1],
      )
      logger.warn('job failed', { type: job.type, error: (error as Error).message })
    }
  }
}

export function startWorker() {
  if (started) return
  started = true
  setInterval(() => {
    tick().catch((error) => logger.error('worker tick failed', { error: (error as Error).message }))
  }, 10_000).unref()
  tick().catch(() => undefined)
  logger.info('job worker started')
}

export async function enqueue(type: string, payload: Record<string, unknown>, runAt = new Date()) {
  const row = await one<{ id: string }>(
    `insert into app_jobs (type, payload, run_at) values ($1,$2,$3) returning id`,
    [type, JSON.stringify(payload), runAt],
  )
  return row!.id
}
