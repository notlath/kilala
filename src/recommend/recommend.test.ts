import { expect, test } from 'vitest'
import type { Source } from '../catalog'
import { recommend } from '.'

const context = { referenceDate: Date.UTC(2026, 0, 15) }
const profile = (options: string[], source: Source) => ({
  flags: [],
  answers: {
    'need.underStress': {
      profileId: 'partner-1',
      questionId: 'need.underStress' as const,
      value: { type: 'multi' as const, options },
      source,
      note: '',
      revision: 1,
      updatedAt: context.referenceDate,
    },
  },
})

test('an empty profile gets conversation starters only', () => {
  const starters = recommend({ answers: {}, flags: [] }, context)
  expect(starters.length).toBeGreaterThan(0)
  expect(starters.every(item => item.kind === 'ask' && item.category === 'discovery' && !item.because.length)).toBe(true)
})

test('the guest’s own questions and flags do not leave the empty-profile state', () => {
  const own = {
    ...profile([], 'confirmed').answers['need.underStress'],
    questionId: 'learn.questions' as const,
    value: { type: 'list' as const, entries: ['What was your first job?'] },
    source: null,
  }
  expect(recommend({ answers: { 'learn.questions': own }, flags: ['need.underStress'] }, context))
    .toEqual(recommend({ answers: {}, flags: [] }, context))
})

test('a guess about hard days becomes one question with a warning, never an action', () => {
  expect(recommend(profile(['advice', 'listen'], 'guess'), context)).toEqual([{
    id: 'support.matched.ask',
    category: 'support',
    kind: 'ask',
    title: 'support.ask.title',
    prompt: 'need.underStress.ask',
    because: [{ questionId: 'need.underStress', value: { type: 'multi', options: ['advice', 'listen'] }, source: 'guess' }],
    warnings: ['recommendation.warning.guess'],
  }])
})

test('a confirmed need for time alone suggests giving space and cites the answer', () => {
  expect(recommend(profile(['timeAlone'], 'confirmed'), context)).toEqual([{
    id: 'support.matched.timeAlone',
    category: 'support',
    kind: 'action',
    title: 'support.timeAlone.title',
    body: 'support.timeAlone.body',
    because: [{ questionId: 'need.underStress', value: { type: 'multi', options: ['timeAlone'] }, source: 'confirmed' }],
    warnings: [],
  }])
})

test('an observation stays an action and is identified as an observation', () => {
  const [item] = recommend(profile(['comfort'], 'observed'), context)
  expect(item).toMatchObject({ id: 'support.matched.comfort', kind: 'action', warnings: ['recommendation.warning.observed'] })
})

test('each selected choice gets one suggestion in catalog order', () => {
  expect(recommend(profile(['distraction', 'listen'], 'confirmed'), context).map(item => item.id))
    .toEqual(['support.matched.listen', 'support.matched.distraction'])
})

test('answers that match no rule yet still leave conversation starters', () => {
  const custom = profile([], 'confirmed')
  const answer = { ...custom.answers['need.underStress'], value: { type: 'multi' as const, options: [], custom: ['A long walk'] } }
  expect(recommend({ answers: { 'need.underStress': answer }, flags: [] }, context)).toEqual(recommend({ answers: {}, flags: [] }, context))
})
