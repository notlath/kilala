import { randomId } from './ids'
import type { Action } from './limits'
import { planMessages, planSchema, promptVersion } from './plan'
import { checkedPlan } from './check'
import { readDetails } from './validateRequest'

export { PlanLimits } from './limits'

type Limits = { getByName(name: string): { fetch(url: string, init: RequestInit): Promise<Response> } }
type WorkersAI = {
  run(model: string, input: { messages: ReturnType<typeof planMessages>; max_tokens: number; response_format: unknown },
    options: { signal: AbortSignal }): Promise<unknown>
}
type Environment = { PLAN_ENABLED?: string; LIMITS?: Limits; AI?: WorkersAI; PLAN_PRIMARY?: string; PLAN_SECONDARY?: string }

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export default {
  async fetch(request: Request, env: Environment, context?: { waitUntil(task: Promise<unknown>): void }) {
    const task = handle(request, env, Date.now() + 15_000)
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<Response>(resolve => {
      timer = setTimeout(() => {
        context?.waitUntil(task)
        resolve(reply({ error: 'timeout' }, 504))
      }, 15_000)
    })
    try {
      return await Promise.race([task, timeout])
    } finally {
      clearTimeout(timer)
    }
  },
}

async function handle(request: Request, env: Environment, deadline: number) {
  const url = new URL(request.url)
  if (url.pathname !== '/api/plan' || url.search) return reply({ error: 'invalid' }, 404)
  if (request.method !== 'POST') return reply({ error: 'invalid' }, 405)
  if (request.headers.get('origin') !== url.origin) return reply({ error: 'invalid' }, 403)
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply({ error: 'invalid' }, 415)
  const { AI, PLAN_PRIMARY, PLAN_SECONDARY } = env
  if (env.PLAN_ENABLED !== '1' || !AI || !PLAN_PRIMARY || !PLAN_SECONDARY || PLAN_PRIMARY === PLAN_SECONDARY) return reply({ error: 'off' }, 503)
  const guest = request.headers.get('x-plan-guest')
  const id = request.headers.get('x-plan-request')
  const day = new Date().toISOString().slice(0, 10)
  if (!guest || !randomId.test(guest) || !id?.startsWith(day + '/') || !randomId.test(id.slice(11))) {
    return reply({ error: 'invalid' }, 400)
  }
  async function count(action: Action) {
    try {
      const counter = env.LIMITS?.getByName(day)
      const result = await counter?.fetch('https://counter/', {
        method: 'POST', body: JSON.stringify({ guest, id, action }),
      })
      if (result?.ok) {
        const status = await result.text()
        if (status === 'invalid') return reply({ error: 'invalid' }, 400)
        if (status === 'ok') return
        if (status === 'guest' || status === 'rapid' || status === 'limit') return reply({ error: status }, 429)
      }
    } catch {
      // A lost reservation response must never authorize inference.
    }
    return reply({ error: 'failed' }, 503)
  }
  if (request.headers.get('x-plan-refund') === '1') {
    if (request.body && !(await request.body.getReader().read()).done) return reply({ error: 'invalid' }, 400)
    return await count('refund') ?? reply({ refunded: true })
  }
  const details = await readDetails(request, deadline)
  if (request.signal.aborted || Date.now() >= deadline) return reply({ error: 'timeout' }, 504)
  if (typeof details === 'number') return reply({ error: 'invalid' }, details)
  const generate = async () => {
    const input = {
      messages: planMessages(details), max_tokens: 1500,
      response_format: { type: 'json_schema', json_schema: planSchema },
    }
    for (const model of [PLAN_PRIMARY, PLAN_SECONDARY]) {
      const first = model === PLAN_PRIMARY
      if (new Date().toISOString().slice(0, 10) !== day) break
      if (!first) {
        if (request.signal.aborted || Date.now() >= deadline) break
        const blocked = await count('fallback')
        if (blocked) return blocked
      }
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
  }
  const denied = await count('start')
  if (denied) return denied
  const result = await generate()
  const expired = () => request.signal.aborted || Date.now() >= deadline
  if (!result.ok || expired()) {
    await count('failed')
    return expired() ? reply({ error: 'timeout' }, 504) : result
  }
  const failure = await count('success')
  if (failure || expired()) {
    await count('failed')
    return failure ?? reply({ error: 'timeout' }, 504)
  }
  result.headers.set('x-plan-request', id)
  return result
}

function outOfAllowance(error: unknown) {
  const failure = error as { status?: number; httpStatusCode?: number; message?: string } | null
  const message = failure?.message ?? ''
  if (/daily (?:free )?(?:limit|quota|allowance)|neurons limit|quota exceeded/i.test(message)) return true
  // A bare 429 could be the account limit. Only retry a clearly short-lived throttle.
  return (failure?.status === 429 || failure?.httpStatusCode === 429) && !/per (?:second|minute)/i.test(message)
}
