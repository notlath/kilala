import { beforeEach, afterEach, expect, test } from 'vitest'
import { Miniflare } from 'miniflare'
import { build } from 'vite'

const built = await build({
  configFile: false, logLevel: 'silent',
  build: { write: false, lib: { entry: 'tests/limits-worker.ts', formats: ['es'], fileName: 'worker' } },
})
const output = Array.isArray(built) ? built[0] : built
if (!('output' in output)) throw Error('Expected Worker bundle')
let mf: Miniflare
let origin: string
beforeEach(async () => {
  mf = new Miniflare({
    modules: true, script: output.output[0].code,
    compatibilityDate: '2026-01-01',
    durableObjects: { LIMITS: { className: 'PlanLimits', useSQLite: true } },
  })
  origin = (await mf.ready).origin
})
afterEach(() => mf.dispose())
const details = {
  language: 'en',
  idea: {
    title: 'Take a late-afternoon walk',
    body: 'Stroll around a nearby park, plaza, or quiet neighborhood as the sun cools down. Keep phones away and talk at an easy pace.',
    budget: 'free', time: 'oneHour', setting: 'outside',
  },
  answers: [{ questionId: 'life.hobbies', entries: ['Walking'] }],
}
async function counter(path: string) {
  return (await fetch(origin + path)).json()
}
async function post(guest: string, id = crypto.randomUUID(), headers = {}, signal?: AbortSignal) {
  const result = await fetch(origin + '/api/plan', {
    method: 'POST', signal, headers: { origin, 'content-type': 'application/json',
      'x-plan-guest': guest, 'x-plan-request': new Date().toISOString().slice(0, 10) + '/' + id, ...headers },
    body: 'x-plan-refund' in headers ? undefined : JSON.stringify(details),
  })
  const body = await result.json()
  if (body.refunded) return 'refunded'
  if (body.error) return body.error
  expect(body.plan).toBeDefined()
  expect(result.headers.get('x-plan-request')).toContain(id)
  return 'success'
}

test('concurrent approvals reserve only three plans per guest', async () => {
  const guest = crypto.randomUUID()
  const results = await Promise.all(Array.from({ length: 6 }, () => post(guest)))
  expect(results.filter(result => result === 'success')).toHaveLength(3)
  expect(await post(guest)).toBe('guest')
})

test('cancelled requests ask the guest to wait instead of claiming their plans are used', async () => {
  const guest = crypto.randomUUID()
  const cancel = new AbortController()
  const waiting = Array.from({ length: 3 }, () => post(guest, undefined, { mode: 'hang' }, cancel.signal).catch(() => 'cancelled'))
  await expect.poll(async () => (await counter('/stored')).rows[0]?.[1].attempts).toBe(3)
  cancel.abort()
  expect(await Promise.all(waiting)).toEqual(['cancelled', 'cancelled', 'cancelled'])
  expect(await post(guest)).toBe('rapid')
})

test('the counter holds only anonymous accounting and deletes it a day later', async () => {
  const guest = crypto.randomUUID()
  const id = crypto.randomUUID()
  const before = Date.now()
  expect(await post(guest, id)).toBe('success')
  const stored = await counter('/stored')
  expect(stored.rows).toEqual([['day', { attempts: 1, entries: [{
    guest, id: expect.stringContaining(id), started: expect.any(Number), status: 'success',
  }] }]])
  expect(stored.alarm).toBeGreaterThanOrEqual(before + 86_400_000)
  expect(stored.alarm).toBeLessThanOrEqual(Date.now() + 86_400_000)
  expect((await counter('/cleanup')).rows).toEqual([])
})

test('only one concurrent copy of an approval runs, even across guests', async () => {
  const id = crypto.randomUUID()
  const results = await Promise.all(Array.from({ length: 4 }, () => post(crypto.randomUUID(), id)))
  expect(results.sort()).toEqual(['rapid', 'rapid', 'rapid', 'success'])
  expect(await post(crypto.randomUUID(), undefined, { mode: 'down' })).toBe('failed')
})

test('failed plans release the guest reservation but rapid attempts are throttled', async () => {
  const guest = crypto.randomUUID()
  expect(await post(guest, undefined, { mode: 'reject' })).toBe('rejected')
  expect(await post(guest)).toBe('success')
  expect(await post(guest)).toBe('success')
  expect(await post(guest)).toBe('rapid')
})

test('fallback consumes another attempt and concurrent guests cannot exceed 100', async () => {
  for (let i = 0; i < 49; i++) {
    expect(await post(crypto.randomUUID(), undefined, { mode: 'fallback' })).toBe('success')
  }
  const results = await Promise.all(Array.from({ length: 6 }, () => post(crypto.randomUUID())))
  expect(results.sort()).toEqual(['limit', 'limit', 'limit', 'limit', 'success', 'success'])
})

test('the last attempt cannot start a fallback', async () => {
  await Promise.all(Array.from({ length: 99 }, () => post(crypto.randomUUID())))
  expect(await post(crypto.randomUUID(), undefined, { mode: 'fallback' })).toBe('limit')
})

test('device refunds belong to the successful guest, once per day, without replay', async () => {
  const guest = crypto.randomUUID()
  const id = crypto.randomUUID()
  const refund = { 'x-plan-refund': '1' }
  expect(await post(guest, id)).toBe('success')
  expect(await post(crypto.randomUUID(), id, refund)).toBe('invalid')
  const refunds = await Promise.all([post(guest, id, refund), post(guest, id, refund)])
  expect(refunds.sort()).toEqual(['invalid', 'refunded'])
  expect(await post(guest, id)).toBe('rapid')
  const second = crypto.randomUUID()
  expect(await post(guest, second)).toBe('success')
  expect(await post(guest, second, refund)).toBe('invalid')
})

test('switching off and invalid identifiers prevent generation', async () => {
  const guest = crypto.randomUUID()
  expect(await post(guest, undefined, { mode: 'off' })).toBe('off')
  expect(await post('not-an-id')).toBe('invalid')
  expect(await post(guest, undefined, { 'x-plan-request': '2000-01-01/' + crypto.randomUUID() })).toBe('invalid')
})

test('a device refund removes one success but leaves the rapid-request limit intact', async () => {
  const guest = crypto.randomUUID()
  const id = crypto.randomUUID()
  for (const key of [id, crypto.randomUUID(), crypto.randomUUID()]) {
    expect(await post(guest, key, { mode: 'fallback' })).toBe('success')
  }
  expect(await post(guest)).toBe('guest')
  expect(await post(guest, id, { 'x-plan-refund': '1' })).toBe('refunded')
  expect(await post(guest)).toBe('rapid')
})
