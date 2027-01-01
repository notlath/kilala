import { mayContain, namesFood } from './food'
import { minutesFor, readPlan, type AiPlan } from './plan'
import type { PlanRequest } from './request'

export type PlanProblem = 'time' | 'price' | 'link' | 'phone' | 'clockTime' | 'date' | 'restriction' | 'dislike'

const months = 'january|february|march|april|may|june|july|august|september|october|november|december|enero|pebrero|marso|abril|mayo|hunyo|hulyo|agosto|setyembre|oktubre|nobyembre|disyembre'
const patterns = {
  price: /[₱$]\s?\d|\b(?:php|p)\s?\d|\b\d[\d,.]*\s?(?:pesos?|piso|php)\b/iu,
  link: /https?:|www\.|\b[a-z0-9-]+\.(?:com|ph|net|org)\b/iu,
  phone: /\+63|\b0\d{9,10}\b|\b\d{3,4}[- ]\d{3,4}[- ]\d{4}\b/u,
  clockTime: /\b\d{1,2}:\d{2}\b|\b\d{1,2}\s?(?:am|pm)\b|\b(?:alas|ala)[- ]\p{L}+/iu,
  date: new RegExp(`\\b(?:${months})\\s+\\d{1,2}\\b|\\b\\d{1,2}\\s+(?:${months})\\b|\\b\\d{1,2}/\\d{1,2}/\\d{2,4}\\b`, 'iu'),
}

export function planText({ introduction, steps, prepare, personalTouch, backup }: AiPlan) {
  return [introduction, ...steps.map(({ text }) => text), ...prepare, personalTouch, backup].join('\n')
}

// The rules in docs/ARCHITECTURE.md that can be checked from the request alone. An empty list does not prove a plan safe.
// Boundaries, uncomfortable topics and dislikes that were not sent have to be checked on the device, which knows them.
export function checkPlan(plan: AiPlan, request: PlanRequest): PlanProblem[] {
  const text = planText(plan)
  const entries = (id: 'food.restrictions' | 'food.dislikes') =>
    request.answers.filter(({ questionId }) => questionId === id).flatMap(answer => answer.entries)
  const written = (Object.keys(patterns) as (keyof typeof patterns)[]).filter(problem => patterns[problem].test(text))
  return [
    ...(plan.steps.reduce((sum, { minutes }) => sum + minutes, 0) > minutesFor[request.idea.time] ? ['time' as const] : []),
    ...written,
    ...(mayContain(text, entries('food.restrictions')) ? ['restriction' as const] : []),
    ...(namesFood(text, entries('food.dislikes')) ? ['dislike' as const] : []),
  ]
}

export function checkedPlan(value: unknown, details: PlanRequest) {
  const plan = readPlan(value)
  return plan && planText(plan).length <= 4000 && !checkPlan(plan, details).length ? plan : null
}
