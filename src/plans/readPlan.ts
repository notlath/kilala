export type AiPlan = {
  introduction: string
  steps: { minutes: number; text: string }[]
  prepare: string[]
  personalTouch: string
  backup: string
}

// Null when the reply is not in the requested format. It does not judge what the plan says.
export function readPlan(reply: unknown): AiPlan | null {
  const plan = (typeof reply === 'string' ? parseJson(reply) : reply) as Partial<Record<keyof AiPlan, unknown>> | null
  if (!plan) return null
  const { introduction, steps, prepare, personalTouch, backup } = plan
  if (!isText(introduction) || !isText(personalTouch) || !isText(backup)) return null
  if (!Array.isArray(prepare) || !prepare.length || !prepare.every(isText)) return null
  if (!Array.isArray(steps) || steps.length < 3 || steps.length > 5 || !steps.every(isStep)) return null
  return { introduction, steps: steps.map(({ minutes, text }) => ({ minutes, text })), prepare, personalTouch, backup }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isStep(value: unknown): value is AiPlan['steps'][number] {
  const step = value as Partial<AiPlan['steps'][number]> | null
  return Number.isInteger(step?.minutes) && step!.minutes! > 0 && isText(step!.text)
}
