import { expect, test } from 'vitest'
import { findQuestion, type AnswerValue, type QuestionId, type Source } from '../catalog'
import type { Answer, AnswerMap } from '../store/records'
import { categoryQuestions, recommend } from '.'
import type { RecommendationCategory } from './types'

const now = new Date(2026, 0, 15, 12).getTime()
const longAgo = new Date(2024, 0, 15).getTime()
type Row = [QuestionId, AnswerValue, Source | null]

const list = (...entries: string[]): AnswerValue => ({ type: 'list', entries })
const multi = (...options: string[]): AnswerValue => ({ type: 'multi', options })
const single = (option: string): AnswerValue => ({ type: 'single', option })

function answersOf(rows: Row[], updatedAt = now): AnswerMap {
  return Object.fromEntries(rows.map(([questionId, value, source]): [QuestionId, Answer] =>
    [questionId, { profileId: 'partner-1', questionId, value, source, note: '', revision: 1, updatedAt }]))
}
function run(rows: Row[], flags: QuestionId[] = [], updatedAt = now) {
  return recommend({ answers: answersOf(rows, updatedAt), flags }, { referenceDate: now })
}
const categoriesOf = (items: ReturnType<typeof run>) => [...new Set(items.map(item => item.category))]
const asked = (items: ReturnType<typeof run>) => items.flatMap(item => item.kind === 'ask' && item.questionId ? [item.questionId] : [])

// One rule fires in each category.
const matching: Row[] = [
  ['comm.directness', single('hints'), 'confirmed'],
  ['need.currentLoad', multi('work'), 'observed'],
  ['need.thanksFor', list('Morning coffee'), 'confirmed'],
  ['food.cuisines', multi('thai', 'korean'), 'confirmed'],
  ['gift.wishes', list('Film camera'), 'confirmed'],
]
const birthday = (year: number, day = 20): Row => ['date.birthday', { type: 'date', month: 1, day, year }, null]

test('the six categories keep one order, and a near occasion only moves gifts to the front', () => {
  expect(categoriesOf(run(matching))).toEqual(['communication', 'support', 'activities', 'dates', 'gifts', 'discovery'])
  expect(categoriesOf(run([...matching, birthday(1998)]))).toEqual(['gifts', 'communication', 'support', 'activities', 'dates', 'discovery'])
  expect(categoriesOf(run([...matching, birthday(1998, 14)]))[0]).toBe('communication')
})

test('the order in which answers were saved changes nothing', () => {
  const rows: Row[] = [
    ...matching,
    ['habit.talkTiming', single('later'), 'guess'], ['habit.disagreement', single('needsTime'), 'confirmed'],
    ['need.underStress', multi('comfort', 'listen'), 'confirmed'], ['need.caring', multi('touch', 'words'), 'guess'],
    ['gift.types', multi('books', 'foodTreats'), 'observed'], ['ent.genres', multi('anime'), 'confirmed'],
  ]
  const expected = run(rows)
  expect(run([...rows].reverse())).toEqual(expected)
  for (const shift of rows.keys()) expect(run([...rows.slice(shift), ...rows.slice(0, shift)])).toEqual(expected)
})

const ofCategory = (items: ReturnType<typeof run>, category: RecommendationCategory) =>
  items.filter(item => item.category === category).map(item => item.id)

test('each rule shows one card before any rule repeats, with rules in factor order', () => {
  const items = run([
    ['comm.goodNews', list('New studio', 'Passed an exam'), 'confirmed'], ['habit.talkTiming', single('later'), 'confirmed'],
    ['comm.preferredChannel', single('inPerson'), 'confirmed'],
    ['need.underStress', multi('listen', 'comfort'), 'confirmed'], ['need.currentLoad', multi('work'), 'confirmed'],
    ['need.thanksFor', list('Morning coffee', 'Driving home'), 'confirmed'], ['need.caring', multi('words', 'help'), 'confirmed'],
    ['habit.qualityTime', multi('quiet', 'conversation'), 'confirmed'],
  ])
  expect(ofCategory(items, 'communication')).toEqual(['comm.goodNews.0', 'comm.timing', 'comm.channel.inPerson', 'comm.goodNews.1'])
  expect(ofCategory(items, 'support')).toEqual(['support.matched.listen', 'support.noAdvice', 'support.load', 'support.matched.comfort'])
  expect(ofCategory(items, 'activities')).toEqual([
    'act.thanks.0', 'act.caring.words', 'act.qualityTime.conversation', 'act.thanks.1', 'act.caring.help', 'act.qualityTime.quiet',
  ])
})

test('a confirmed second card of a rule still comes before an observed first card of another', () => {
  const items = run([
    ['comm.goodNews', list('New studio', 'Passed an exam'), 'confirmed'], ['comm.directness', single('hints'), 'observed'],
    ['need.underStress', multi('advice', 'comfort'), 'confirmed'], ['need.currentLoad', multi('work'), 'observed'],
    ['need.caring', multi('words', 'help'), 'confirmed'], ['need.thanksFor', list('Morning coffee'), 'observed'],
  ])
  expect(ofCategory(items, 'communication')).toEqual(['comm.goodNews.0', 'comm.goodNews.1', 'comm.hints'])
  expect(ofCategory(items, 'support')).toEqual(['support.matched.advice', 'support.matched.comfort', 'support.load'])
  expect(ofCategory(items, 'activities')).toEqual(['act.caring.words', 'act.caring.help', 'act.thanks.0'])
})

test.each<[RecommendationCategory, QuestionId, string[]]>([
  ['communication', 'comm.directness', ['ask.gaps.comm.goodNews', 'ask.gaps.comm.directness', 'ask.gaps.comm.preferredChannel']],
  ['support', 'need.currentLoad', ['ask.gaps.need.underStress', 'ask.gaps.need.asksForSupport', 'ask.gaps.need.stressSigns']],
  ['activities', 'need.thanksFor', ['ask.gaps.need.thanksFor', 'ask.gaps.need.caring', 'ask.gaps.habit.showsAffection']],
  ['dates', 'food.cuisines', ['ask.gaps.food.cuisines', 'ask.gaps.life.travel', 'ask.gaps.ent.genres']],
  ['gifts', 'gift.wishes', ['ask.gaps.gift.wishes', 'ask.gaps.gift.types', 'ask.gaps.gift.flowers']],
])('%s without a matched rule asks up to three of its own questions, and nothing is asked twice', (category, removed, expected) => {
  const items = run(matching.filter(([id]) => id !== removed))
  expect(items.filter(item => item.category === category).map(item => item.id)).toEqual(expected)
  expect(categoriesOf(items)).toHaveLength(6)
  expect(new Set(asked(items)).size).toBe(asked(items).length)
})

test('a category with only guessed answers left asks about those instead', () => {
  const guessed: Row[] = categoryQuestions.communication.map(id => [id, id === 'comm.goodNews' ? list('A trip') : single('notSure'), 'confirmed'])
  const rows = guessed.filter(([id]) => id !== 'comm.goodNews' && id !== 'comm.directness')
  const items = run([...rows, ['comm.directness', single('direct'), 'guess']], ['comm.goodNews'])
  expect(items.filter(item => item.category === 'communication').map(item => item.id))
    .toEqual(['ask.flagged.comm.goodNews', 'ask.guess.comm.directness'])
  expect(new Set(asked(items)).size).toBe(asked(items).length)
})

test('a flagged question stays first under Questions to ask while its category has others', () => {
  const items = run([], ['need.underStress'])
  expect(items.filter(item => item.category === 'discovery')[0].id).toBe('ask.flagged.need.underStress')
  expect(asked(items.filter(item => item.category === 'support'))).not.toContain('need.underStress')
})

test('ideas that filters or limits removed are not replaced by questions', () => {
  const thai: Row = ['food.cuisines', multi('thai'), 'confirmed']
  const items = recommend({ answers: answersOf([thai, ['food.dislikes', list('Peanuts'), 'guess']]), flags: [] }, { referenceDate: now })
  expect(items.some(item => item.category === 'dates')).toBe(false)
  const filtered = recommend({ answers: answersOf([thai]), flags: [] }, { referenceDate: now, budget: 'free' })
  expect(filtered.some(item => item.category === 'dates')).toBe(false)
})

test('a guessed “no gifts” that is asked elsewhere brings no gift question', () => {
  expect(run([['gift.types', multi('noGifts'), 'guess']], ['gift.types']).some(item => item.category === 'gifts')).toBe(false)
})

test('the questions of a category are in factor order and belong to one category', () => {
  const all = Object.values(categoryQuestions).flat()
  expect(new Set(all).size).toBe(all.length)
  for (const ids of Object.values(categoryQuestions)) {
    const factors = ids.map(id => findQuestion(id).factor ?? 99)
    expect(factors).toEqual([...factors].sort((left, right) => left - right))
  }
})

test('old evidence is flagged on every card in every category', () => {
  const items = run(matching, [], longAgo)
  const explained = items.filter(item => item.because.length)
  expect(categoriesOf(explained)).toHaveLength(6)
  for (const item of explained) for (const reason of item.because) expect(reason.stale).toBe(true)
})

test.each<[string, Row[], object]>([
  ['age range', [['basic.ageRange', single('age55Plus'), null]], {}],
  ['relationship', [['basic.relationship', single('married'), null]], {}],
  ['duration', [['basic.duration', single('over10Years'), null]], {}],
  ['birth year', [birthday(1960)], {}],
  ['celebrations', [['date.celebrations', multi('christmas'), null]], {}],
  ['pronouns and nickname', [], { partner: { id: 'partner-1', role: 'partner', nickname: 'Someone Else', pronouns: 'he' } }],
  ['self-reports', [], { self: answersOf([['need.underStress', multi('advice'), null], ['food.cuisines', multi('italian'), null]]) }],
  ['locale', [], { locale: 'fil' }],
])('%s never changes which suggestions appear or their order', (_name, rows, presentation) => {
  const base = [...matching, birthday(1998)]
  const changed = { flags: [], answers: answersOf([...base.filter(([id]) => !rows.some(row => row[0] === id)), ...rows]), ...presentation }
  expect(recommend(changed, { referenceDate: now })).toEqual(run(base))
})
