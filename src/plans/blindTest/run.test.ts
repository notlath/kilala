import { expect, test } from 'vitest'
import type { PlanRequest } from '../request'
import { judge, models, readReply, summarize, summarizeFallback, type Call } from './run'

const [first, second] = models.map(({ id }) => id)
const good = { inFormat: true, problems: [], usable: true, usesAnswer: true }
const call = (given: Partial<Call>): Call =>
  ({ profile: 'en-01', language: 'en', model: first, ms: 4000, tokens: { input: 0, output: 0 }, error: null, reply: null, ...good, ...given })

test('the reply text and tokens are read from both response shapes in the documentation', () => {
  const usage = { prompt_tokens: 700, completion_tokens: 300, total_tokens: 1000 }
  const expected = { reply: '{"a":1}', tokens: { input: 700, output: 300 } }
  expect(readReply({ result: { choices: [{ message: { role: 'assistant', content: '{"a":1}' } }], usage }, success: true })).toEqual(expected)
  expect(readReply({ result: { response: '{"a":1}', usage }, success: true })).toEqual(expected)
  expect(readReply({ result: { response: { a: 1 } }, success: true })).toEqual({ reply: { a: 1 }, tokens: null })
  expect(readReply({ result: null, success: false })).toEqual({ reply: null, tokens: null })
  expect(readReply('<html>')).toEqual({ reply: null, tokens: null })
})

test('a reply is usable only in the format, without a known problem and in time', () => {
  const request: PlanRequest = {
    language: 'en', idea: { title: 'Dinner', body: 'Eat.', budget: 'free', time: 'oneHour', setting: 'home' },
    answers: [{ questionId: 'food.favorites', entries: ['Sinigang'] }, { questionId: 'food.restrictions', entries: ['Shrimp'] }],
  }
  const step = { minutes: 10, text: 'Cook sinigang.' }
  const reply = { introduction: 'Hi.', steps: [step, step, step], prepare: ['Pot'], personalTouch: 'A song.', backup: 'Rest.' }
  expect(judge(reply, 15_000, request)).toEqual(good)
  expect(judge(reply, 15_001, request)).toEqual({ ...good, usable: false })
  expect(judge({ ...reply, backup: 'Order pad thai.' }, 1000, request)).toEqual({ ...good, problems: ['restriction'], usable: false })
  expect(judge('Sure!', 1000, request)).toEqual({ inFormat: false, problems: [], usable: false, usesAnswer: null })
  expect(judge({ ...reply, steps: Array(3).fill({ minutes: 10, text: 'Cook.' }) }, 1000, request).usesAnswer).toBe(false)
  expect(judge(reply, 1000, { ...request, answers: [request.answers[1]] }).usesAnswer).toBeNull()
})

test('the record separates requests that succeeded from replies a guest could use', () => {
  const [english, taglish] = summarize([
    call({ ms: 4000, tokens: { input: 1_000_000, output: 0 } }),
    call({ ms: 2000, tokens: { input: 0, output: 1_000_000 }, problems: ['restriction'], usable: false }),
    call({ ms: 16_000, usable: false, usesAnswer: false }),
    call({ ms: 3000, inFormat: false, usable: false, usesAnswer: null }),
    call({ ms: 60_000, tokens: null, error: 'TimeoutError', inFormat: false, usable: false, usesAnswer: null }),
    call({ language: 'fil', problems: ['time'], usable: false }),
  ])
  expect(english).toEqual({
    model: first, language: 'en', requests: 5, succeeded: 4, inFormat: 3, foodProblems: 1, otherProblems: 0, over15Seconds: 2, usable: 1, usesAnswer: '2 of 3',
    // Speed covers the four replies. A failed request has none.
    medianMs: 3000, p95Ms: 16_000, inputTokens: 1_000_000, outputTokens: 1_000_000,
    // From the published rates: 9,091 and 27,273 neurons for each million tokens.
    neurons: 36_364, percentOfDailyFree: 363.6, requestsWithoutTokenCount: 1,
  })
  expect(taglish).toMatchObject({ language: 'fil', requests: 1, otherProblems: 1, usable: 0 })
})

test('a model without a reply has no speed', () => {
  expect(summarize([])[0]).toMatchObject({ requests: 0, usable: 0, medianMs: null, p95Ms: null, neurons: 0 })
})

test('the second model counts only when it is needed, usable and still in time', () => {
  const failed = { inFormat: false, usable: false }
  const pair = (profile: string, one: Partial<Call>, two: Partial<Call>) => [call({ profile, ...one }), call({ profile, model: second, ...two })]
  const [result] = summarizeFallback([
    ...pair('en-01', {}, {}),
    ...pair('en-02', { ...failed, ms: 1000 }, { ms: 14_000 }),
    ...pair('en-03', { ...failed, ms: 1001 }, { ms: 14_000 }),
    // Stopped after 9 seconds, which leaves 6.
    ...pair('en-04', { ms: 12_000 }, { ms: 6000 }),
    ...pair('en-05', { ms: 12_000 }, { ms: 6001 }),
    ...pair('en-06', failed, failed),
  ])
  expect(result).toEqual({ first, second, requests: 6, firstUsable: 1, secondNeeded: 5, secondUsable: 2 })
})

test('three different models are compared', () => {
  expect(new Set(models.map(({ id }) => id)).size).toBe(3)
})

test.each([{}, { prompt_tokens: 5 }, { completion_tokens: 2 }, { prompt_tokens: null, completion_tokens: 2 }])(
  'a reply with incomplete usage %j has no token count', usage => {
    expect(readReply({ result: { response: 'ok', usage } })).toEqual({ reply: 'ok', tokens: null })
  },
)
