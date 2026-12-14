import { withApi } from '@/lib/api/handler'
import { ok } from '@/lib/api/response'
import { aiStatus } from '@/lib/services/ai'

export const runtime = 'nodejs'

export const GET = withApi({ auth: 'required' }, async () => ok(aiStatus()))
