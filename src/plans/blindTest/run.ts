// The models of the blind test and what is recorded about them. scripts/blind-test.mjs makes the calls.
import type { Locale } from '../../i18n'
import { checkPlan, planText, type PlanProblem } from '../check'
import { planSchema, readPlan } from '../plan'
import type { PlanRequest } from '../request'

const format = { response_format: { type: 'json_schema', json_schema: planSchema } }
const longestReply = 1500

// All three run on the Workers Free plan. IDs, settings and rates are from Cloudflare's documentation on 25 December 2026:
// https://developers.cloudflare.com/workers-ai/models/ and https://developers.cloudflare.com/workers-ai/platform/pricing/
// The rates are neurons for each million tokens. docs/AI_PLAN_EVALUATION.md says why these three.
export const models = [
  {
    id: '@cf/google/gemma-4-26b-a4b-it',
    // It thinks by default, which would use the free allowance on text nobody sees.
    settings: { ...format, max_completion_tokens: longestReply, chat_template_kwargs: { enable_thinking: false } },
    rates: { input: 9_091, output: 27_273 },
  },
  {
    id: '@cf/aisingapore/gemma-sea-lion-v4-27b-it',
    settings: { ...format, max_tokens: longestReply },
    rates: { input: 31_876, output: 50_488 },
  },
  {
    id: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    settings: { ...format, max_tokens: longestReply },
    rates: { input: 26_668, output: 204_805 },
  },
]

const freeNeuronsPerDay = 10_000
const slowest = 15_000
// How long the first model may take if a second one still has to answer within the 15 seconds.
const slowestFirst = 9_000

export type Call = {
  profile: string
  language: Locale
  model: string
  ms: number
  // Null when the reply did not say, as after a timeout. Those tokens may still have used the allowance.
  tokens: { input: number; output: number } | null
  error: string | null
  reply: unknown
} & Verdict

// A request can succeed and still give nothing a guest could use, so each step is recorded on its own.
export type Verdict = {
  inFormat: boolean
  problems: PlanProblem[]
  // In the format, without a known problem and within 15 seconds. It does not mean that a person found the plan good or safe.
  usable: boolean
  // Whether the plan repeats something the partner said. Null when nothing was sent that it could repeat.
  usesAnswer: boolean | null
}

type Usage = { prompt_tokens: number; completion_tokens: number }
type Body = { result?: { choices?: { message?: { content?: unknown } }[]; response?: unknown; usage?: Usage } | null }

// Models answer in one of two shapes: a chat completion, or a plain response that can already be an object.
export function readReply(body: unknown): Pick<Call, 'reply' | 'tokens'> {
  const result = (body as Body | null)?.result
  const usage = result?.usage
  return {
    reply: result?.choices?.[0]?.message?.content ?? result?.response ?? null,
    tokens: usage && Number.isSafeInteger(usage.prompt_tokens) && Number.isSafeInteger(usage.completion_tokens)
      ? { input: usage.prompt_tokens, output: usage.completion_tokens }
      : null,
  }
}

export function judge(reply: unknown, ms: number, request: PlanRequest): Verdict {
  const plan = readPlan(reply)
  if (!plan) return { inFormat: false, problems: [], usable: false, usesAnswer: null }
  const problems = checkPlan(plan, request)
  const likes = request.answers.filter(({ questionId }) => questionId !== 'food.restrictions' && questionId !== 'food.dislikes')
    .flatMap(({ entries }) => entries.map(entry => entry.toLowerCase()))
  const text = planText(plan).toLowerCase()
  return {
    inFormat: true, problems, usable: !problems.length && ms <= slowest,
    usesAnswer: likes.length ? likes.some(entry => text.includes(entry)) : null,
  }
}

export function summarize(calls: Call[]) {
  return models.flatMap(({ id, rates }) => (['en', 'fil'] as const).map(language => {
    const own = calls.filter(call => call.model === id && call.language === language)
    const answered = own.filter(({ error }) => !error)
    const times = answered.map(({ ms }) => ms).sort((left, right) => left - right)
    // Nearest rank. With 10 replies the 95th percentile is the slowest one.
    const percentile = (share: number) => times[Math.ceil(times.length * share) - 1] ?? null
    const count = (test: (call: Call) => boolean) => own.filter(test).length
    const total = (kind: 'input' | 'output') => own.reduce((sum, { tokens }) => sum + (tokens?.[kind] ?? 0), 0)
    const [inputTokens, outputTokens] = [total('input'), total('output')]
    const neurons = Math.round((inputTokens * rates.input + outputTokens * rates.output) / 1_000_000)
    return {
      model: id,
      language,
      requests: own.length,
      succeeded: answered.length,
      inFormat: count(({ inFormat }) => inFormat),
      foodProblems: count(({ problems }) => problems.includes('restriction') || problems.includes('dislike')),
      otherProblems: count(({ problems }) => problems.some(problem => problem !== 'restriction' && problem !== 'dislike')),
      over15Seconds: count(({ ms }) => ms > slowest),
      usable: count(({ usable }) => usable),
      usesAnswer: `${count(({ usesAnswer }) => usesAnswer === true)} of ${count(({ usesAnswer }) => usesAnswer !== null)}`,
      medianMs: percentile(0.5),
      p95Ms: percentile(0.95),
      inputTokens,
      outputTokens,
      neurons,
      percentOfDailyFree: Math.round(neurons / freeNeuronsPerDay * 1000) / 10,
      requestsWithoutTokenCount: count(({ tokens }) => !tokens),
    }
  }))
}

// What would have happened if the second model had been asked whenever the first gave nothing usable within 9 seconds.
// Worked out from calls that were made anyway, so it uses no allowance.
export function summarizeFallback(calls: Call[]) {
  const [first, ...others] = models.map(({ id }) => id)
  return others.map(second => {
    const pairs = calls.filter(({ model }) => model === first).flatMap(call => {
      const next = calls.find(({ profile, model }) => profile === call.profile && model === second)
      return next ? [{ call, next }] : []
    })
    const missed = pairs.filter(({ call }) => !call.usable || call.ms > slowestFirst)
    const rescued = missed.filter(({ call, next }) => next.usable && Math.min(call.ms, slowestFirst) + next.ms <= slowest)
    return { first, second, requests: pairs.length, firstUsable: pairs.length - missed.length, secondNeeded: missed.length, secondUsable: rescued.length }
  })
}
