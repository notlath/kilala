import { expect, test } from 'vitest'
import { planMessages, readPlan } from './plan'
import type { PlanRequest } from './request'

const request: PlanRequest = {
  language: 'en',
  idea: { title: 'Try a Thai dinner spot together', body: 'Share a curry.', budget: '500To2000', time: 'oneHour', setting: 'outside' },
  answers: [{ questionId: 'food.cuisines', entries: ['Thai'] }],
}
const step = { minutes: 20, text: 'Walk there together.' }
const plan = {
  introduction: 'A slow dinner.', steps: [step, step, step], prepare: ['A reservation'],
  personalTouch: 'Let your partner order first.', backup: 'Order in instead.',
}

test('the prompt asks for each part of a plan and says "your partner"', () => {
  const [system, user] = planMessages(request)
  for (const part of ['"introduction"', '"steps"', '"minutes"', '"prepare"', '"personalTouch"', '"backup"']) {
    expect(system.content).toContain(part)
  }
  expect(system.content).toMatch(/three to five/i)
  expect(system.content).toContain('"your partner"')
  expect(user).toEqual({ role: 'user', content: JSON.stringify(request) })
})

test('the prompt names the language and its word for the partner', () => {
  expect(planMessages(request)[0].content).toContain('Write in English')
  const taglish = planMessages({ ...request, language: 'fil' })[0].content
  expect(taglish).toContain('Taglish')
  expect(taglish).toContain('"partner mo"')
  expect(taglish).not.toContain('"your partner"')
})

test.each([['oneHour', 60], ['halfDay', 300], ['fullDay', 600]] as const)('%s allows %i minutes', (time, minutes) => {
  expect(planMessages({ ...request, idea: { ...request.idea, time } })[0].content).toContain(`at most ${minutes} minutes`)
})

test('a reply in the requested format is read, as text or as an object', () => {
  expect(readPlan(JSON.stringify(plan))).toEqual(plan)
  expect(readPlan(plan)).toEqual(plan)
  expect(readPlan({ ...plan, steps: [step, step, step, step, step] })?.steps).toHaveLength(5)
})

test.each<[string, unknown]>([
  ['prose', 'Here is your plan!'],
  ['a fenced block', `\`\`\`json\n${JSON.stringify(plan)}\n\`\`\``],
  ['cut off', JSON.stringify(plan).slice(0, -5)],
  ['null', null],
  ['two steps', { ...plan, steps: [step, step] }],
  ['six steps', { ...plan, steps: Array(6).fill(step) }],
  ['a step without a time', { ...plan, steps: [step, step, { text: 'Eat.' }] }],
  ['a time in words', { ...plan, steps: [step, step, { minutes: '20', text: 'Eat.' }] }],
  ['a time of zero', { ...plan, steps: [step, step, { minutes: 0, text: 'Eat.' }] }],
  ['nothing to prepare', { ...plan, prepare: [] }],
  ['one string to prepare', { ...plan, prepare: 'A reservation' }],
  ['a blank part', { ...plan, backup: ' ' }],
  ['a missing part', { ...plan, personalTouch: undefined }],
])('%s is not in the requested format', (_name, reply) => {
  expect(readPlan(reply)).toBeNull()
})
