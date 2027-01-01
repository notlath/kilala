import { expect, test, vi } from 'vitest'
import worker from './worker'

const origin = 'https://kilala.test'
const details = {
  language: 'en',
  idea: {
    title: 'Take a late-afternoon walk',
    body: 'Stroll around a nearby park, plaza, or quiet neighborhood as the sun cools down. Keep phones away and talk at an easy pace.',
    budget: 'free', time: 'oneHour', setting: 'outside',
  },
  answers: [{ questionId: 'life.hobbies', entries: ['Walking'] }],
}
const plan = {
  introduction: 'Walk together.',
  steps: ['Pick a route.', 'Walk.', 'Head back.'].map(text => ({ text, minutes: 15 })),
  prepare: ['Shoes'], personalTouch: 'Find a shady path.', backup: 'Wait for cooler weather.',
}
function post(body: unknown = details, from = origin) {
  return new Request(origin + '/api/plan', {
    method: 'POST', headers: {
      'x-plan-guest': crypto.randomUUID(), 'x-plan-request': new Date().toISOString().slice(0, 10) + '/' + crypto.randomUUID(),
      origin: from, 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
}
const models = {
  PLAN_ENABLED: '1', PLAN_PRIMARY: 'fake-one', PLAN_SECONDARY: 'fake-two',
  LIMITS: { getByName: () => ({ fetch: async () => new Response('ok') }) },
}

test('only configured Workers AI receives approved details and returns a checked private response', async () => {
  const calls: unknown[] = []
  const AI = { async run(model: string, input: unknown) { calls.push({ model, input }); return { response: plan } } }
  expect((await worker.fetch(post(), { AI })).status).toBe(503)
  const result = await worker.fetch(post(), { AI, ...models })
  expect(result.headers.get('cache-control')).toContain('no-store')
  expect(await result.json()).toEqual({ plan, model: models.PLAN_PRIMARY, promptVersion: 1 })
  expect(calls).toHaveLength(1)
  expect(JSON.stringify(calls)).toContain('Walking')
})

test('cross-origin, oversized, invented or private fields never reach inference', async () => {
  let calls = 0
  const AI = { async run() { calls++; return { response: plan } } }
  for (const [request, status] of [
    [post(details, 'https://elsewhere.test'), 403],
    [post('x'.repeat(17000)), 413],
    [post({ ...details, note: 'private' }), 400],
    [post({ ...details, idea: { ...details.idea, budget: 'over2000' } }), 400],
    [post({ ...details, answers: [{ questionId: 'habit.boundaries', entries: ['private'] }] }), 400],
    [post({ ...details, answers: [{ ...details.answers[0], source: 'observed' }] }), 400],
    [post(null), 400],
  ] as const) {
    const result = await worker.fetch(request, { ...models, AI })
    expect(result.status).toBe(status)
    expect(await result.text()).not.toContain('private')
  }
  expect(calls).toBe(0)
})

test.each(['failed', 'malformed', 'over budget', 'slow'])('a %s first response gets one fallback with identical input', async failure => {
  vi.useFakeTimers()
  try {
    const calls: unknown[] = []
    const AI = { async run(model: string, input: unknown) {
      calls.push(input)
      if (model === models.PLAN_SECONDARY) return { choices: [{ message: { content: JSON.stringify(plan) } }] }
      if (failure === 'failed') throw Error('private')
      if (failure === 'slow') return new Promise(() => {})
      return { response: failure === 'malformed' ? '{}' : { ...plan, backup: 'Pay ₱500' } }
    } }
    const result = worker.fetch(post(), { ...models, AI })
    await vi.advanceTimersByTimeAsync(8999)
    if (failure === 'slow') expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(await (await result).json()).toEqual({ plan, model: models.PLAN_SECONDARY, promptVersion: 1 })
    expect(calls).toHaveLength(2)
    expect(calls[1]).toEqual(calls[0])
  } finally { vi.useRealTimers() }
})

test('provider allowance exhaustion stops immediately', async () => {
  let calls = 0
  const AI = { async run() { calls++; throw { status: 429 } } }
  expect((await worker.fetch(post(), { AI, ...models })).status).toBe(429)
  expect(calls).toBe(1)
})

test('two hanging models share a hard 15 second deadline even when they ignore abort', async () => {
  vi.useFakeTimers()
  try {
    const calls: string[] = []
    const AI = { async run(model: string) { calls.push(model); return new Promise(() => {}) } }
    const result = worker.fetch(post(), { AI, ...models })
    await vi.advanceTimersByTimeAsync(15000)
    expect((await result).status).toBe(504)
    expect(calls).toEqual(['fake-one', 'fake-two'])
  } finally { vi.useRealTimers() }
})

test('a cancelled caller stops the first attempt without starting the second', async () => {
  const request = post()
  const controller = new AbortController()
  const calls: string[] = []
  const AI = { async run(model: string) {
    calls.push(model)
    controller.abort()
    return { response: plan }
  } }
  const result = await worker.fetch(new Request(request, { signal: controller.signal }), { ...models, AI })
  expect(result.ok).toBe(false)
  expect(calls).toEqual(['fake-one'])
})

test('two rejected replies are never echoed or logged', async () => {
  const spies = (['log', 'warn', 'error', 'info', 'debug'] as const).map(key => vi.spyOn(console, key).mockImplementation(() => {}))
  try {
    const calls: string[] = []
    const AI = { async run(model: string) { calls.push(model); return { response: 'private' } } }
    const result = await worker.fetch(post(), { ...models, AI })
    expect(result.status).toBe(422)
    expect(await result.json()).toEqual({ error: 'rejected' })
    expect(calls).toEqual(['fake-one', 'fake-two'])
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  } finally { vi.restoreAllMocks() }
})

test.each([10000, 16000])('a %i ms upload never skips the first model or extends the deadline', async delay => {
  vi.useFakeTimers()
  try {
    const calls: string[] = []
    const AI = { async run(model: string) { calls.push(model); return { response: plan } } }
    const body = new ReadableStream({
      start(stream) {
        setTimeout(() => {
          stream.enqueue(new TextEncoder().encode(JSON.stringify(details)))
          stream.close()
        }, delay)
      },
    })
    const init = { body, duplex: 'half' as const }
    const response = worker.fetch(new Request(post(), init), { AI, ...models })
    await vi.advanceTimersByTimeAsync(15000)
    expect(calls).toEqual(delay < 15000 ? ['fake-one'] : [])
    expect((await response).status).toBe(delay < 15000 ? 200 : 504)
  } finally { vi.useRealTimers() }
})

test('a temporary per-model throttle still permits the other model', async () => {
  const AI = { async run(model: string) {
    if (model === 'fake-one') throw { status: 429, message: 'Model rate limit per minute' }
    return { response: plan }
  } }
  expect((await worker.fetch(post(), { AI, ...models })).status).toBe(200)
})

test('a stalled reservation cannot extend the deadline or authorize a plan', async () => {
  vi.useFakeTimers()
  try {
    const AI = { run: vi.fn() }
    const LIMITS = { getByName: () => ({ fetch: () => new Promise<Response>(() => {}) }) }
    const result = worker.fetch(post(), { ...models, AI, LIMITS })
    await vi.advanceTimersByTimeAsync(15_000)
    expect((await Promise.race([result, Promise.resolve(new Response())])).status).toBe(504)
    expect(AI.run).not.toHaveBeenCalled()
  } finally { vi.useRealTimers() }
})

test('only anonymous IDs and accounting actions reach the counter, even when fallback accounting fails', async () => {
  const request = post()
  const inputs: unknown[] = []
  const LIMITS = { getByName: () => ({
    async fetch(_url: string, init: RequestInit) {
      const command = JSON.parse(String(init.body))
      inputs.push(command)
      if (command.action === 'fallback') throw Error('counter unavailable')
      return new Response('ok')
    },
  }) }
  const AI = { run: vi.fn(async () => ({ response: null })) }
  const response = await worker.fetch(request, { ...models, AI, LIMITS })
  expect(response.status).toBe(503)
  expect(AI.run).toHaveBeenCalledTimes(1)
  expect(inputs).toEqual(['start', 'fallback', 'failed'].map(action => ({
    guest: request.headers.get('x-plan-guest'), id: request.headers.get('x-plan-request'), action,
  })))
})
