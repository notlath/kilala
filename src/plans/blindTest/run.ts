// The models of the blind test and what is recorded about them. scripts/blind-test.mjs makes the calls.

const format = { response_format: { type: 'json_object' } }
const longestReply = 1500

// All three run on the Workers Free plan. IDs, settings and rates are from Cloudflare's documentation on 25 December 2026:
// https://developers.cloudflare.com/workers-ai/models/ and https://developers.cloudflare.com/workers-ai/platform/pricing/
// The rates are neurons for each million tokens.
export const models = [
  {
    id: '@cf/aisingapore/gemma-sea-lion-v4-27b-it',
    settings: { ...format, max_tokens: longestReply },
    rates: { input: 31_876, output: 50_488 },
  },
  {
    id: '@cf/google/gemma-4-26b-a4b-it',
    // It thinks by default, which would use the free allowance on text nobody sees.
    settings: { ...format, max_completion_tokens: longestReply, chat_template_kwargs: { enable_thinking: false } },
    rates: { input: 9_091, output: 27_273 },
  },
  {
    id: '@cf/meta/llama-4-scout-17b-16e-instruct',
    settings: { ...format, max_tokens: longestReply },
    rates: { input: 24_545, output: 77_273 },
  },
]

const freeNeuronsPerDay = 10_000

export type Call = {
  profile: string
  model: string
  ms: number
  inFormat: boolean
  // Null when the reply did not say, as after a timeout. Those tokens may still have used the allowance.
  tokens: { input: number; output: number } | null
  error: string | null
  reply: unknown
}

type Usage = { prompt_tokens: number; completion_tokens: number }
type Body = { result?: { choices?: { message?: { content?: unknown } }[]; response?: unknown; usage?: Usage } | null }

// Models answer in one of two shapes: a chat completion, or a plain response that can already be an object.
export function readReply(body: unknown): Pick<Call, 'reply' | 'tokens'> {
  const result = (body as Body | null)?.result
  const usage = result?.usage
  return {
    reply: result?.choices?.[0]?.message?.content ?? result?.response ?? null,
    tokens: usage ? { input: usage.prompt_tokens, output: usage.completion_tokens } : null,
  }
}

export function summarize(calls: Call[]) {
  return models.map(({ id, rates }) => {
    const own = calls.filter(call => call.model === id)
    const times = own.filter(({ error }) => !error).map(({ ms }) => ms).sort((left, right) => left - right)
    const total = (kind: 'input' | 'output') => own.reduce((sum, { tokens }) => sum + (tokens?.[kind] ?? 0), 0)
    const [inputTokens, outputTokens] = [total('input'), total('output')]
    const neurons = Math.round((inputTokens * rates.input + outputTokens * rates.output) / 1_000_000)
    return {
      model: id,
      requests: own.length,
      inFormat: own.filter(({ inFormat }) => inFormat).length,
      failed: own.length - times.length,
      medianMs: times[Math.floor((times.length - 1) / 2)] ?? null,
      slowestMs: times.at(-1) ?? null,
      over15Seconds: times.filter(ms => ms > 15_000).length,
      inputTokens,
      outputTokens,
      neurons,
      percentOfDailyFree: Math.round(neurons / freeNeuronsPerDay * 1000) / 10,
      requestsWithoutTokenCount: own.filter(({ tokens }) => !tokens).length,
    }
  })
}
