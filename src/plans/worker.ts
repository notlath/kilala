import { planMessages, planSchema, promptVersion } from './plan'
import { checkedPlan } from './check'
import { readDetails } from './validateRequest'

type WorkersAI = {
  run(model: string, input: { messages: ReturnType<typeof planMessages>; max_tokens: number; response_format: unknown },
    options: { signal: AbortSignal }): Promise<unknown>
}
type Environment = { AI?: WorkersAI; PLAN_PRIMARY?: string; PLAN_SECONDARY?: string }

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export default {
  async fetch(request: Request, env: Environment) {
    const deadline = Date.now() + 15_000
    const url = new URL(request.url)
    if (url.pathname !== '/api/plan' || url.search) return reply({ error: 'invalid' }, 404)
    if (request.method !== 'POST') return reply({ error: 'invalid' }, 405)
    if (request.headers.get('origin') !== url.origin) return reply({ error: 'invalid' }, 403)
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply({ error: 'invalid' }, 415)
    const { AI, PLAN_PRIMARY, PLAN_SECONDARY } = env
    if (!AI || !PLAN_PRIMARY || !PLAN_SECONDARY || PLAN_PRIMARY === PLAN_SECONDARY) return reply({ error: 'off' }, 503)
    const details = await readDetails(request, deadline)
    if (request.signal.aborted || Date.now() >= deadline) return reply({ error: 'timeout' }, 504)
    if (typeof details === 'number') return reply({ error: 'invalid' }, details)
    const input = {
      messages: planMessages(details), max_tokens: 1500,
      response_format: { type: 'json_schema', json_schema: planSchema },
    }
    for (const model of [PLAN_PRIMARY, PLAN_SECONDARY]) {
      const first = model === PLAN_PRIMARY
      const until = first ? Math.min(Date.now() + 9000, deadline) : deadline
      if (request.signal.aborted || Date.now() >= deadline) break
      const controller = new AbortController()
      const signal = AbortSignal.any([controller.signal, request.signal])
      const timer = setTimeout(() => controller.abort(), until - Date.now())
      try {
        const stopped = new Promise<null>(resolve => signal.addEventListener('abort', () => resolve(null), { once: true }))
        const result = await Promise.race([stopped, AI.run(model, input, { signal })]) as {
          response?: unknown; choices?: { message?: { content?: unknown } }[]
        } | null
        if (signal.aborted || Date.now() >= until) continue
        const plan = checkedPlan(result?.choices?.[0]?.message?.content ?? result?.response, details)
        if (Date.now() >= until) continue
        if (plan) return reply({ plan, model, promptVersion })
        if (!first) return reply({ error: 'rejected' }, 422)
      } catch (error) {
        if (outOfAllowance(error)) return reply({ error: 'limit' }, 429)
        if (!first && !signal.aborted) return reply({ error: 'failed' }, 502)
      } finally {
        clearTimeout(timer)
      }
    }
    return reply({ error: 'timeout' }, 504)
  },
}

function outOfAllowance(error: unknown) {
  const failure = error as { status?: number; httpStatusCode?: number; message?: string } | null
  const message = failure?.message ?? ''
  if (/daily (?:free )?(?:limit|quota|allowance)|neurons limit|quota exceeded/i.test(message)) return true
  // A bare 429 could be the account limit. Only retry a clearly short-lived throttle.
  return (failure?.status === 429 || failure?.httpStatusCode === 429) && !/per (?:second|minute)/i.test(message)
}
