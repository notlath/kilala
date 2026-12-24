import { expect, test } from 'vitest'
import type { AnswerValue, QuestionId, Source } from '../catalog'
import { communicationRules } from '../i18n/communicationRules'
import { support } from '../i18n/support'
import type { Answer, AnswerMap } from '../store/records'
import { recommend, supportDefault, supportReferral } from '.'

const context = { referenceDate: Date.UTC(2026, 0, 15) }
const answer = (
  questionId: QuestionId,
  value: AnswerValue,
  source: Source | null,
  updatedAt = context.referenceDate,
): Answer => ({
  profileId: 'partner-1',
  questionId,
  value,
  source,
  note: '',
  revision: 1,
  updatedAt,
})
const profile = (options: string[], source: Source) => ({
  flags: [],
  answers: {
    'need.underStress': answer('need.underStress', { type: 'multi', options }, source),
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

test('a confirmed need for time alone suggests giving space and holding off on solutions', () => {
  expect(recommend(profile(['timeAlone'], 'confirmed'), context)).toEqual([
    {
      id: 'support.matched.timeAlone',
      category: 'support',
      kind: 'action',
      title: 'support.timeAlone.title',
      body: 'support.timeAlone.body',
      because: [{ questionId: 'need.underStress', value: { type: 'multi', options: ['timeAlone'] }, source: 'confirmed' }],
      warnings: [],
    },
    {
      id: 'support.noAdvice',
      category: 'support',
      kind: 'action',
      title: 'support.noAdvice.title',
      body: 'support.noAdvice.body',
      because: [{ questionId: 'need.underStress', value: { type: 'multi', options: ['timeAlone'] }, source: 'confirmed' }],
      warnings: [],
    },
  ])
})

test('selecting advice omits support.noAdvice', () => {
  expect(recommend(profile(['advice', 'timeAlone'], 'confirmed'), context).map(item => item.id))
    .toEqual(['support.matched.advice', 'support.matched.timeAlone'])
})

test('an observation stays an action and is identified as an observation', () => {
  const [item] = recommend(profile(['comfort'], 'observed'), context)
  expect(item).toMatchObject({ id: 'support.matched.comfort', kind: 'action', warnings: ['recommendation.warning.observed'] })
})

test('each selected choice gets one suggestion in catalog order followed by noAdvice when advice is absent', () => {
  expect(recommend(profile(['distraction', 'listen'], 'confirmed'), context).map(item => item.id))
    .toEqual(['support.matched.listen', 'support.matched.distraction', 'support.noAdvice'])
})

test('answers that match no rule yet still leave conversation starters', () => {
  const custom = profile([], 'confirmed')
  const customOnly = { ...custom.answers['need.underStress'], value: { type: 'multi' as const, options: [], custom: ['A long walk'] } }
  expect(recommend({ flags: [], answers: { 'need.underStress': customOnly } }, context)).toEqual(recommend({ flags: [], answers: {} }, context))
})

test.each<['confirmed' | 'observed' | 'guess', 'action' | 'ask', string[]]>([
  ['confirmed', 'action', []],
  ['observed', 'action', ['recommendation.warning.observed']],
  ['guess', 'ask', ['recommendation.warning.guess']],
])('comm.timing varies cleanly with source (%s)', (source, kind, warnings) => {
  const [item] = recommend({ flags: [],
    answers: { 'habit.talkTiming': answer('habit.talkTiming', { type: 'single', option: 'later' }, source) },
  }, context)
  expect(item).toMatchObject({ category: 'communication', kind, warnings })
  expect(item.id).toBe(kind === 'ask' ? 'comm.timing.ask' : 'comm.timing')
})

test('comm.timing combines talkTiming and disagreement using the weakest source', () => {
  const [item] = recommend({ flags: [],
    answers: {
      'habit.talkTiming': answer('habit.talkTiming', { type: 'single', option: 'later' }, 'confirmed'),
      'habit.disagreement': answer('habit.disagreement', { type: 'single', option: 'needsTime' }, 'guess'),
    },
  }, context)
  expect(item).toMatchObject({
    id: 'comm.timing.ask',
    kind: 'ask',
    prompt: 'habit.disagreement.ask',
    warnings: ['recommendation.warning.guess'],
  })
  expect(item.because.map(reason => reason.questionId)).toEqual(['habit.talkTiming', 'habit.disagreement'])
})

test.each<['confirmed' | 'observed' | 'guess', 'action' | 'ask', string[]]>([
  ['confirmed', 'action', []],
  ['observed', 'action', ['recommendation.warning.observed']],
  ['guess', 'ask', ['recommendation.warning.guess']],
])('comm.channel varies cleanly with source (%s)', (source, kind, warnings) => {
  const [item] = recommend({ flags: [],
    answers: { 'comm.preferredChannel': answer('comm.preferredChannel', { type: 'single', option: 'inPerson' }, source) },
  }, context)
  expect(item).toMatchObject({ category: 'communication', kind, warnings })
  expect(item.id).toBe(kind === 'ask' ? 'comm.channel.ask' : 'comm.channel.inPerson')
})

test.each<['confirmed' | 'observed' | 'guess', string[]]>([
  ['confirmed', []],
  ['observed', ['recommendation.warning.observed']],
  ['guess', ['recommendation.warning.guess']],
])('act-policy communication and support rules vary cleanly with source (%s)', (source, warnings) => {
  const answers: AnswerMap = {
    'comm.directness': answer('comm.directness', { type: 'single', option: 'hints' }, source),
    'comm.goodNews': answer('comm.goodNews', { type: 'list', entries: ['Passed the board exam'] }, source),
    'habit.myPart': answer('habit.myPart', { type: 'single', option: 'discussNow' }, null),
    'habit.disagreement': answer('habit.disagreement', { type: 'single', option: 'quiet' }, source),
    'need.asksForSupport': answer('need.asksForSupport', { type: 'single', option: 'quiet' }, source),
    'need.stressSigns': answer('need.stressSigns', { type: 'list', entries: ['Skips lunch'] }, source),
    'need.currentLoad': answer('need.currentLoad', { type: 'multi', options: ['work'] }, source),
  }
  const items = recommend({ flags: [], answers }, context)
  for (const id of ['comm.hints', 'comm.goodNews.0', 'comm.pattern', 'support.quietSignals.0', 'support.load']) {
    expect(items.find(item => item.id === id)).toMatchObject({ kind: 'action', warnings })
  }
  expect(items.find(item => item.id === 'comm.gentleStart')).toMatchObject({ kind: 'action', warnings: [] })
  expect(items.find(item => item.id === 'comm.goodNews.0')?.values).toEqual({ item: 'Passed the board exam' })
  expect(items.find(item => item.id === 'support.quietSignals.0')?.values).toEqual({ sign: 'Skips lunch' })
  expect(items.find(item => item.id === 'comm.pattern')?.because.map(reason => reason.questionId))
    .toEqual(['habit.myPart', 'habit.disagreement'])
  expect(items.find(item => item.id === 'support.quietSignals.0')?.because.map(reason => reason.questionId))
    .toEqual(['need.asksForSupport', 'need.stressSigns'])
})

test('comm.pattern also triggers when the user withdraws and the partner pushes', () => {
  const items = recommend({ flags: [],
    answers: {
      'habit.myPart': answer('habit.myPart', { type: 'single', option: 'quiet' }, null),
      'habit.disagreement': answer('habit.disagreement', { type: 'single', option: 'discussNow' }, 'observed'),
    },
  }, context)
  expect(items.map(item => item.id)).toEqual(['comm.pattern'])
  expect(items[0]).toMatchObject({ kind: 'action', warnings: ['recommendation.warning.observed'] })
})

test('notSure, noPreference, nothingUnusual and custom text never trigger option rules', () => {
  const items = recommend({ flags: [],
    answers: {
      'habit.talkTiming': answer('habit.talkTiming', { type: 'single', option: 'notSure' }, 'confirmed'),
      'comm.preferredChannel': answer('comm.preferredChannel', { type: 'single', option: 'noPreference' }, 'confirmed'),
      'need.currentLoad': answer('need.currentLoad', { type: 'multi', options: ['nothingUnusual'], custom: ['Moving'] }, 'confirmed'),
      'comm.directness': answer('comm.directness', { type: 'single', option: null, custom: 'Gives hints' }, 'confirmed'),
    },
  }, context)
  expect(items).toEqual(recommend({ flags: [], answers: {} }, context))
})

test('ordering places confirmed before observed before guess, then lower factor rank first', () => {
  const items = recommend({ flags: [],
    answers: {
      'comm.directness': answer('comm.directness', { type: 'single', option: 'waits' }, 'confirmed'),
      'comm.goodNews': answer('comm.goodNews', { type: 'list', entries: ['New studio'] }, 'observed'),
      'habit.talkTiming': answer('habit.talkTiming', { type: 'single', option: 'planned' }, 'guess'),
      'need.currentLoad': answer('need.currentLoad', { type: 'multi', options: ['family'] }, 'confirmed'),
      'need.underStress': answer('need.underStress', { type: 'multi', options: ['advice'] }, 'observed'),
    },
  }, context)
  expect(items.filter(item => item.category === 'communication').map(item => item.id))
    .toEqual(['comm.hints', 'comm.goodNews.0', 'comm.timing.ask'])
  expect(items.filter(item => item.category === 'support').map(item => item.id))
    .toEqual(['support.load', 'support.matched.advice'])
})

test('demographic and date answers leave recommendations completely unchanged', () => {
  const base: AnswerMap = {
    'comm.directness': answer('comm.directness', { type: 'single', option: 'hints' }, 'confirmed'),
    'need.currentLoad': answer('need.currentLoad', { type: 'multi', options: ['work'] }, 'observed'),
  }
  const withDemographics: AnswerMap = {
    ...base,
    'basic.relationship': answer('basic.relationship', { type: 'single', option: 'married' }, null),
    'basic.duration': answer('basic.duration', { type: 'single', option: 'over10Years' }, null),
    'basic.ageRange': answer('basic.ageRange', { type: 'single', option: 'age25To34' }, null),
    'date.birthday': answer('date.birthday', { type: 'date', month: 5, day: 12, year: 1995 }, null),
  }
  expect(recommend({ flags: [], answers: withDemographics }, context)).toEqual(recommend({ flags: [], answers: base }, context))
})

test('editing or clearing an answer immediately removes outdated tips', () => {
  const initial = recommend({ flags: [],
    answers: { 'comm.directness': answer('comm.directness', { type: 'single', option: 'hints' }, 'confirmed') },
  }, context)
  expect(initial.map(item => item.id)).toEqual(['comm.hints'])

  const edited = recommend({ flags: [],
    answers: { 'comm.directness': answer('comm.directness', { type: 'single', option: 'direct' }, 'confirmed') },
  }, context)
  expect(edited.some(item => item.id === 'comm.hints')).toBe(false)
})

test('support.default and support.referral stay separate from personalised advice with no invented reasons', () => {
  expect(supportDefault({ flags: [], answers: {} })).toMatchObject({ id: 'support.default', title: 'support.default.title', body: 'support.default.body' })
  expect(supportDefault(profile(['timeAlone'], 'confirmed'))).toBeNull()
  expect(supportReferral).toEqual({ id: 'support.referral', title: 'support.referral.title', body: 'support.referral.body' })
})

test('rule texts in both locales avoid forbidden claim words', () => {
  const forbiddenEn = /\b(will|guarantee|always|never|type|style)\b/i
  const forbiddenFil = /\b(will|guarantee|always|never|type|style|sigurado|garantiya|palagi|laging|hinding-hindi)\b/i
  for (const area of [communicationRules, support]) {
    for (const text of Object.values(area.en)) expect(text).not.toMatch(forbiddenEn)
    for (const text of Object.values(area.fil)) expect(text).not.toMatch(forbiddenFil)
  }
})
