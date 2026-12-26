import { expect, test } from 'vitest'
import { planMessages, planSchema, readPlan } from './plan'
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
  expect(user.role).toBe('user')
  for (const part of ['Try a Thai dinner spot together', 'Share a curry.', '500 to 2000 pesos', 'together in person', '\ncuisines: ["Thai"]']) {
    expect(user.content).toContain(part)
  }
  expect(user.content).not.toContain('food.')
})

// SEA-LION repeated the request instead of answering it when the last thing it read was the request as JSON.
test('the messages end by asking for the plan, not with the request', () => {
  const [, user] = planMessages(request)
  expect(user.content.split('\n').at(-1)).toMatch(/^Now write the plan/)
  expect(user.content).not.toContain('{')
})

test('food limits come first and are asked for only when there are any', () => {
  const [system, user] = planMessages({ ...request, answers: [
    ...request.answers, { questionId: 'food.restrictions', entries: ['Beef'] }, { questionId: 'food.dislikes', entries: ['Okra'] },
  ] })
  expect(system.content).toMatch(/most important first:\n- Treat each food under "Must avoid" as a serious allergy/)
  expect(user.content).toContain('Must avoid: ["Beef"]\nDislikes: ["Okra"]\ncuisines: ["Thai"]')
  expect(planMessages(request)[0].content).not.toMatch(/Must avoid|Dislikes|okay for/)
})

// Plans once said "check the list", which means nothing to a reader who sees only the plan. With "what your partner avoids",
// one plan told the reader to select those ingredients. The wording is positive, so that a slip cannot reverse it.
test.each([['en', '"okay for your partner"'], ['fil', '"okay para sa partner mo"']] as const)('food limits are mentioned in words a reader understands in %s', (language, words) => {
  const [system] = planMessages({ ...request, language, answers: [{ questionId: 'food.dislikes', entries: ['Okra'] }] })
  expect(system.content).toContain(words)
  expect(system.content).not.toMatch(/"the list"|your partner avoids|iniiwasan/)
})

test('the plan speaks to the reader and claims nothing as done', () => {
  const [system] = planMessages(request)
  expect(system.content).toContain('Speak to the reader as "you"')
  expect(system.content).toContain('already')
})

test('the schema asks for the same parts as the reader', () => {
  expect(planSchema.required).toEqual(Object.keys(plan))
  expect(planSchema.properties.steps).toMatchObject({ minItems: 3, maxItems: 5 })
})

test('the prompt names the language and its word for the partner', () => {
  expect(planMessages(request)[0].content).toContain('Write in English')
  const taglish = planMessages({ ...request, language: 'fil' })[0].content
  expect(taglish).toContain('Taglish')
  expect(taglish).toContain('"partner mo"')
  expect(taglish).not.toContain('"your partner"')
})

test.each([['oneHour', 60], ['halfDay', 300], ['fullDay', 600]] as const)('%s allows %i minutes', (time, minutes) => {
  expect(planMessages({ ...request, idea: { ...request.idea, time } })[0].content).toContain(`together they are at most ${minutes}.`)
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
