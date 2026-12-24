import { expect, test } from 'vitest'
import type { AnswerValue, QuestionId, Source } from '../catalog'
import { activitiesMessages } from '../i18n/activities'
import { communicationRules } from '../i18n/communicationRules'
import { discoveryMessages } from '../i18n/discovery'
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

test('the guest’s own questions and facts alone stay in the empty-profile state, while a flag leaves it', () => {
  const own = {
    ...profile([], 'confirmed').answers['need.underStress'],
    questionId: 'learn.questions' as const,
    value: { type: 'list' as const, entries: ['What was your first job?'] },
    source: null,
  }
  const distance = answer('basic.distance', { type: 'single', option: 'sameArea' }, null)
  expect(recommend({ answers: { 'learn.questions': own, 'basic.distance': distance }, flags: [] }, context))
    .toEqual(recommend({ answers: {}, flags: [] }, context))

  const flaggedOnly = recommend({ answers: { 'learn.questions': own }, flags: ['need.underStress'] }, context)
  expect(flaggedOnly.find(item => item.category === 'discovery')).toMatchObject({
    id: 'ask.flagged.need.underStress',
    category: 'discovery',
    kind: 'ask',
    questionId: 'need.underStress',
    prompt: 'need.underStress.ask',
    because: [],
  })
})

test('a guess about hard days becomes one question with a warning, never an action', () => {
  expect(recommend(profile(['advice', 'listen'], 'guess'), context).filter(item => item.category === 'support')).toEqual([{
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
  expect(recommend(profile(['timeAlone'], 'confirmed'), context).filter(item => item.category === 'support')).toEqual([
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
  expect(recommend(profile(['advice', 'timeAlone'], 'confirmed'), context).filter(item => item.category === 'support').map(item => item.id))
    .toEqual(['support.matched.advice', 'support.matched.timeAlone'])
})

test('an observation stays an action and is identified as an observation', () => {
  const [item] = recommend(profile(['comfort'], 'observed'), context).filter(candidate => candidate.category === 'support')
  expect(item).toMatchObject({ id: 'support.matched.comfort', kind: 'action', warnings: ['recommendation.warning.observed'] })
})

test('each selected choice gets one suggestion in catalog order, with noAdvice after the first when advice is absent', () => {
  expect(recommend(profile(['distraction', 'listen'], 'confirmed'), context).filter(item => item.category === 'support').map(item => item.id))
    .toEqual(['support.matched.listen', 'support.noAdvice', 'support.matched.distraction'])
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
  }, context).filter(item => item.category === 'communication')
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
  }, context).filter(item => item.category === 'communication')
  expect(initial.map(item => item.id)).toEqual(['comm.hints'])

  const edited = recommend({ flags: [],
    answers: { 'comm.directness': answer('comm.directness', { type: 'single', option: 'direct' }, 'confirmed') },
  }, context).filter(item => item.category === 'communication')
  expect(edited.some(item => item.id === 'comm.hints')).toBe(false)
})

test('support.default and support.referral stay separate from personalised advice with no invented reasons', () => {
  expect(supportDefault({ flags: [], answers: {} })).toMatchObject({ id: 'support.default', title: 'support.default.title', body: 'support.default.body' })
  expect(supportDefault(profile(['timeAlone'], 'confirmed'))).toBeNull()
  expect(supportReferral).toEqual({ id: 'support.referral', title: 'support.referral.title', body: 'support.referral.body' })
})

test('rule texts in both locales avoid forbidden claim words', () => {
  const forbiddenEn = /\b(will|guarantee|always|never|type|style|primary)\b/i
  const forbiddenFil = /\b(will|guarantee|always|never|type|style|primary|sigurado|garantiya|palagi|laging|hinding-hindi)\b/i
  for (const area of [activitiesMessages, communicationRules, discoveryMessages, support]) {
    for (const text of Object.values(area.en)) expect(text).not.toMatch(forbiddenEn)
    for (const text of Object.values(area.fil)) expect(text).not.toMatch(forbiddenFil)
  }
  expect(activitiesMessages.en['activity.caring.touch.body'].toLowerCase()).toContain('ask')
  expect(activitiesMessages.en['activity.afterConflict.closeness.body'].toLowerCase()).toContain('ask first')
  expect(activitiesMessages.en['activity.afterConflict.spaceFirst.body'].toLowerCase()).toContain('check')
})

test.each<['confirmed' | 'observed' | 'guess', string[]]>([
  ['confirmed', []],
  ['observed', ['recommendation.warning.observed']],
  ['guess', ['recommendation.warning.guess']],
])('act.thanks and act.reciprocate use the act policy cleanly across sources (%s)', (source, warnings) => {
  const items = recommend({
    flags: [],
    answers: {
      'need.thanksFor': answer('need.thanksFor', { type: 'list', entries: ['Making breakfast', 'Driving home'] }, source),
      'habit.showsAffection': answer('habit.showsAffection', { type: 'multi', options: ['help', 'words'] }, source),
    },
  }, context).filter(item => item.category === 'activities')

  expect(items.map(item => item.id)).toEqual(['act.thanks.0', 'act.reciprocate.words', 'act.thanks.1', 'act.reciprocate.help'])
  for (const item of items) expect(item).toMatchObject({ kind: 'action', warnings })
  expect(items[0].values).toEqual({ item: 'Making breakfast' })
  expect(items[2].values).toEqual({ item: 'Driving home' })
})

test.each<['confirmed' | 'observed' | 'guess', 'action' | 'ask', string[]]>([
  ['confirmed', 'action', []],
  ['observed', 'action', ['recommendation.warning.observed']],
  ['guess', 'ask', ['recommendation.warning.guess']],
])('act.caring requires two or more selected values and follows confirmFirst (%s)', (source, kind, warnings) => {
  const single = recommend({
    flags: [],
    answers: { 'need.caring': answer('need.caring', { type: 'multi', options: ['words'], custom: ['Writing letters'] }, source) },
  }, context).filter(item => item.category === 'activities')
  expect(single.filter(item => !item.id.startsWith('ask.gaps.'))).toEqual([])

  const multi = recommend({
    flags: [],
    answers: { 'need.caring': answer('need.caring', { type: 'multi', options: ['touch', 'words'] }, source) },
  }, context).filter(item => item.category === 'activities')
  if (kind === 'ask') {
    expect(multi).toEqual([{
      id: 'act.caring.ask',
      category: 'activities',
      kind: 'ask',
      title: 'activity.caring.askTitle',
      prompt: 'need.caring.ask',
      because: [{ questionId: 'need.caring', value: { type: 'multi', options: ['touch', 'words'] }, source: 'guess' }],
      warnings,
    }])
    return
  }
  expect(multi.map(item => item.id)).toEqual(['act.caring.words', 'act.caring.touch'])
  for (const item of multi) expect(item).toMatchObject({ kind: 'action', warnings })
})

test.each<['confirmed' | 'observed' | 'guess', 'action' | 'ask', string[]]>([
  ['confirmed', 'action', []],
  ['observed', 'action', ['recommendation.warning.observed']],
  ['guess', 'ask', ['recommendation.warning.guess']],
])('act.qualityTime and act.afterConflict follow confirmFirst (%s)', (source, kind, warnings) => {
  const items = recommend({
    flags: [],
    answers: {
      'habit.qualityTime': answer('habit.qualityTime', { type: 'multi', options: ['quiet', 'conversation'] }, source),
      'habit.afterConflict': answer('habit.afterConflict', { type: 'single', option: 'spaceFirst' }, source),
    },
  }, context).filter(item => item.category === 'activities')

  if (kind === 'ask') {
    expect(items.map(item => item.id)).toEqual(['act.qualityTime.ask', 'act.afterConflict.ask'])
    for (const item of items) expect(item).toMatchObject({ kind: 'ask', warnings })
    return
  }
  expect(items.map(item => item.id)).toEqual(['act.qualityTime.conversation', 'act.afterConflict.spaceFirst', 'act.qualityTime.quiet'])
  for (const item of items) expect(item).toMatchObject({ kind: 'action', warnings })
})

test('act.afterConflict ignores notSure and custom-only text, and activities sort by source then factor', () => {
  const ignored = recommend({
    flags: [],
    answers: {
      'habit.afterConflict': answer('habit.afterConflict', { type: 'single', option: 'notSure' }, 'confirmed'),
      'habit.qualityTime': answer('habit.qualityTime', { type: 'multi', options: [], custom: ['Road trips'] }, 'confirmed'),
      'habit.showsAffection': answer('habit.showsAffection', { type: 'multi', options: [], custom: ['Cooking'] }, 'confirmed'),
    },
  }, context).filter(item => item.category === 'activities')
  expect(ignored).toEqual([])

  const ordered = recommend({
    flags: [],
    answers: {
      'habit.afterConflict': answer('habit.afterConflict', { type: 'single', option: 'closeness' }, 'confirmed'),
      'need.thanksFor': answer('need.thanksFor', { type: 'list', entries: ['Checking in'] }, 'observed'),
      'habit.qualityTime': answer('habit.qualityTime', { type: 'multi', options: ['goingOut'] }, 'guess'),
      'need.caring': answer('need.caring', { type: 'multi', options: ['attention', 'help'] }, 'confirmed'),
    },
  }, context).filter(item => item.category === 'activities')
  expect(ordered.map(item => item.id)).toEqual([
    'act.caring.attention',
    'act.afterConflict.closeness',
    'act.caring.help',
    'act.thanks.0',
    'act.qualityTime.ask',
  ])
})

test('discovery prioritizes flagged, then guesses, then stale, then gaps, by factor then questionnaire order, with no duplicates', () => {
  const staleDate = Date.UTC(2024, 0, 1)
  const items = recommend({
    flags: ['habit.afterConflict', 'comm.goodNews', 'need.appreciated'],
    answers: {
      // Flagged + confirmed -> resolved (not in ask.flagged)
      'need.appreciated': answer('need.appreciated', { type: 'list', entries: ['Thoughtful notes'] }, 'confirmed'),
      // Flagged + guessed -> stays in ask.flagged once (not duplicated in ask.guess or ask.stale)
      'comm.goodNews': answer('comm.goodNews', { type: 'list', entries: ['Promotion'] }, 'guess', staleDate),
      // Unflagged guesses (act policy and non-matching confirmFirst) -> ask.guess sorted by factor then questionnaire order
      'food.favorites': answer('food.favorites', { type: 'list', entries: ['Kare-kare'] }, 'guess', staleDate),
      'need.thanksFor': answer('need.thanksFor', { type: 'list', entries: ['Cooking'] }, 'guess'),
      'need.caring': answer('need.caring', { type: 'multi', options: ['words'] }, 'guess'),
      'habit.boundaries': answer('habit.boundaries', { type: 'list', entries: ['No surprise visits'] }, 'observed'),
      // Stale confirmed answers -> ask.stale sorted by factor then questionnaire order
      'habit.disagreement': answer('habit.disagreement', { type: 'single', option: 'quiet' }, 'confirmed', staleDate),
      'comm.directness': answer('comm.directness', { type: 'single', option: 'direct' }, 'confirmed', staleDate),
      // Saved notSure answer (factor 8) -> not a gap
      'habit.talkTiming': answer('habit.talkTiming', { type: 'single', option: 'notSure' }, 'confirmed'),
      // Fresh confirmed answer -> not stale, not a gap
      'need.asksForSupport': answer('need.asksForSupport', { type: 'single', option: 'direct' }, 'confirmed'),
    },
  }, context)

  const discovery = items.filter(item => item.category === 'discovery')
  expect(discovery.map(item => item.id)).toEqual([
    // 1. Flagged (factor 7 before factor 12; resolved need.appreciated omitted)
    'ask.flagged.comm.goodNews',
    'ask.flagged.habit.afterConflict',
    // 2. Guesses / needsAsking (factor 6, 9, 10, null)
    'ask.guess.need.thanksFor',
    'ask.guess.need.caring',
    'ask.guess.food.favorites',
    'ask.guess.habit.boundaries',
    // 3. Stale (factor 8: communication section 2 before habits section 8)
    'ask.stale.comm.directness',
    'ask.stale.habit.disagreement',
    // 4. Gaps (factor 2..8 unanswered, excluding habit.myPart, learn.questions, habit.talkTiming notSure)
    'ask.gaps.habit.expectations',
    'ask.gaps.comm.preferredChannel',
  ])
  // Support and gifts match no rule here, so their gaps are asked there instead.
  expect(items.filter(item => item.category === 'support').map(item => item.id))
    .toEqual(['ask.gaps.need.underStress', 'ask.gaps.need.stressSigns', 'ask.gaps.need.currentLoad'])
  expect(items.filter(item => item.category === 'gifts')[0].id).toBe('ask.gaps.gift.wishes')

  // Unanswered prompts never fabricate a because entry
  const flaggedUnanswered = discovery.find(item => item.id === 'ask.flagged.habit.afterConflict')
  expect(flaggedUnanswered).toMatchObject({ because: [], questionId: 'habit.afterConflict' })
  for (const gap of discovery.filter(item => item.id.startsWith('ask.gaps.'))) {
    expect(gap.because).toEqual([])
    expect(gap.kind === 'ask' && gap.questionId).toBeTruthy()
  }

  // Stale prompt asks "Is this still true?" with saved answer and source
  const stale = discovery.find(item => item.id === 'ask.stale.comm.directness')
  expect(stale).toMatchObject({
    title: 'discovery.stale.title',
    prompt: 'comm.directness.ask',
    because: [{ questionId: 'comm.directness', value: { type: 'single', option: 'direct' }, source: 'confirmed', stale: true }],
  })

  // Observed confirmedOnly boundary carries the non-permission warning
  const boundary = discovery.find(item => item.id === 'ask.guess.habit.boundaries')
  expect(boundary?.warnings).toContain('discovery.warning.confirmedOnly')
})

test('confirmFirst category asks win over ask.guess, while explicit flags win over confirmFirst asks without duplicates', () => {
  const staleDate = Date.UTC(2024, 0, 1)
  const unflagged = recommend({
    flags: [],
    answers: {
      'need.underStress': answer('need.underStress', { type: 'multi', options: ['advice'] }, 'guess', staleDate),
      'need.caring': answer('need.caring', { type: 'multi', options: ['words', 'touch'] }, 'guess'),
    },
  }, context)
  expect(unflagged.filter(item => item.id.includes('need.underStress') || item.id === 'support.matched.ask').map(item => item.id))
    .toEqual(['support.matched.ask'])
  expect(unflagged.filter(item => item.id.includes('need.caring') || item.id === 'act.caring.ask').map(item => item.id))
    .toEqual(['act.caring.ask'])

  const flagged = recommend({
    flags: ['need.underStress'],
    answers: {
      'need.underStress': answer('need.underStress', { type: 'multi', options: ['advice'] }, 'guess'),
    },
  }, context)
  expect(flagged.filter(item => item.id.includes('need.underStress') || item.id === 'support.matched.ask').map(item => item.id))
    .toEqual(['ask.flagged.need.underStress'])
})

test('resolving a flagged, guessed or stale question removes its discovery prompt immediately', () => {
  const staleDate = Date.UTC(2024, 0, 1)
  const before = recommend({
    flags: ['habit.afterConflict'],
    answers: {
      'need.thanksFor': answer('need.thanksFor', { type: 'list', entries: ['Listening'] }, 'guess'),
      'comm.directness': answer('comm.directness', { type: 'single', option: 'direct' }, 'confirmed', staleDate),
    },
  }, context)
  expect(before.some(item => item.id === 'ask.flagged.habit.afterConflict')).toBe(true)
  expect(before.some(item => item.id === 'ask.guess.need.thanksFor')).toBe(true)
  expect(before.some(item => item.id === 'ask.stale.comm.directness')).toBe(true)

  const after = recommend({
    flags: ['habit.afterConflict'],
    answers: {
      'habit.afterConflict': answer('habit.afterConflict', { type: 'single', option: 'spaceFirst' }, 'confirmed'),
      'need.thanksFor': answer('need.thanksFor', { type: 'list', entries: ['Listening'] }, 'confirmed'),
      'comm.directness': answer('comm.directness', { type: 'single', option: 'direct' }, 'confirmed', context.referenceDate),
    },
  }, context)
  expect(after.some(item => item.id === 'ask.flagged.habit.afterConflict')).toBe(false)
  expect(after.some(item => item.id === 'ask.guess.need.thanksFor')).toBe(false)
  expect(after.some(item => item.id === 'ask.stale.comm.directness')).toBe(false)
})
