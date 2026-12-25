import { expect, test } from 'vitest'
import { models, readReply, summarize, type Call } from './run'

test('the reply text and tokens are read from both response shapes in the documentation', () => {
  const usage = { prompt_tokens: 700, completion_tokens: 300, total_tokens: 1000 }
  const expected = { reply: '{"a":1}', tokens: { input: 700, output: 300 } }
  expect(readReply({ result: { choices: [{ message: { role: 'assistant', content: '{"a":1}' } }], usage }, success: true })).toEqual(expected)
  expect(readReply({ result: { response: '{"a":1}', usage }, success: true })).toEqual(expected)
  expect(readReply({ result: { response: { a: 1 } }, success: true })).toEqual({ reply: { a: 1 }, tokens: null })
  expect(readReply({ result: null, success: false })).toEqual({ reply: null, tokens: null })
  expect(readReply('<html>')).toEqual({ reply: null, tokens: null })
})

test('the record counts format, speed and free allowance for each model', () => {
  const model = models[0]
  const call = (ms: number, inFormat: boolean, tokens: Call['tokens'], error: string | null = null): Call =>
    ({ profile: 'en-01', model: model.id, ms, inFormat, tokens, error, reply: null })
  const [summary] = summarize([
    call(4000, true, { input: 1_000_000, output: 0 }),
    call(2000, true, { input: 0, output: 1_000_000 }),
    call(16_000, false, { input: 0, output: 0 }),
    call(60_000, false, null, 'TimeoutError'),
  ])
  expect(summary).toEqual({
    model: '@cf/aisingapore/gemma-sea-lion-v4-27b-it',
    requests: 4, inFormat: 2, failed: 1,
    // Speed covers the three replies. A failed request has none.
    medianMs: 4000, slowestMs: 16_000, over15Seconds: 1,
    inputTokens: 1_000_000, outputTokens: 1_000_000,
    // From the published rates: 31,876 and 50,488 neurons for each million tokens.
    neurons: 82_364, percentOfDailyFree: 823.6, requestsWithoutTokenCount: 1,
  })
})

test('a model without a reply has no speed', () => {
  const [, second] = summarize([])
  expect(second).toMatchObject({ requests: 0, inFormat: 0, medianMs: null, slowestMs: null, neurons: 0 })
})

test('three different models are compared', () => {
  expect(new Set(models.map(({ id }) => id)).size).toBe(3)
})
