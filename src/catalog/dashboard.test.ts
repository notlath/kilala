import { expect, test } from 'vitest'
import { questions, sections, type QuestionId, type Source } from '.'
import { dashboard } from './dashboard'
import type { AnswerValue } from './types'

type Given = { value: AnswerValue; source: Source | null }

const today = new Date(2026, 11, 24, 15)
const list = (source: Source | null = 'confirmed'): Given => ({ value: { type: 'list', entries: ['Sample'] }, source })
const notSure = (source: Source): Given => ({ value: { type: 'single', option: 'notSure' }, source })
const date = (month: number, day: number, year: number | null = null): Given => ({ value: { type: 'date', month, day, year }, source: null })
const read = (answers: Partial<Record<QuestionId, Given>>, flags: QuestionId[] = [], resume: QuestionId | null = null) =>
  dashboard({ answers, flags, resume }, today)

const asked = questions.filter(({ section }) => section !== 'learn')
const all = (source: Source, changed: Partial<Record<QuestionId, Given>> = {}) => ({
  ...Object.fromEntries(asked.map(({ id, sourcePolicy }) => [id, list(sourcePolicy === 'none' ? null : source)])),
  ...changed,
})

test('an empty profile starts at the first question with nothing counted', () => {
  const result = read({})
  expect(result).toMatchObject({
    next: { question: { id: 'need.underStress' }, reason: 'start' },
    answered: 0, total: asked.length, dates: [],
    evidence: { confirmed: 0, observed: 0, guess: 0, unsure: 0, facts: 0 },
  })
  expect(result.sections.map(({ id }) => id)).toEqual(sections.map(({ id }) => id))
  expect(result.sections.every(({ answered }) => !answered.length)).toBe(true)
})

test('coverage leaves out flags and the guest’s own questions', () => {
  const result = read({ 'food.favorites': list(), 'learn.questions': list(null) }, ['food.cuisines', 'need.caring'])
  expect(result.answered).toBe(1)
  expect(result.total).toBe(asked.length)
  expect(result.sections.find(({ id }) => id === 'food')).toMatchObject({
    answered: [{ id: 'food.favorites' }], next: { id: 'food.cuisines' }, total: 6,
  })
  expect(result.sections.reduce((sum, section) => sum + section.total, 0)).toBe(result.total)
})

test('clearing an answer lowers coverage', () => {
  expect(read({ 'food.favorites': list(), 'food.dislikes': list() }).answered).toBe(2)
  expect(read({ 'food.favorites': list() }).answered).toBe(1)
})

test('a corrected guess moves between sources and leaves coverage unchanged', () => {
  const before = read({ 'food.favorites': list('guess'), 'food.dislikes': list('observed') })
  const after = read({ 'food.favorites': list('confirmed'), 'food.dislikes': list('observed') })
  expect(before.evidence).toEqual({ confirmed: 0, observed: 1, guess: 1, unsure: 0, facts: 0 })
  expect(after.evidence).toEqual({ confirmed: 1, observed: 1, guess: 0, unsure: 0, facts: 0 })
  expect(after.answered).toBe(before.answered)
})

test('facts and "Not sure" are answered, and are counted apart from the sources', () => {
  const result = read({ 'date.birthday': date(1, 2), 'habit.talkTiming': notSure('confirmed'), 'gift.surprises': notSure('guess') })
  expect(result.answered).toBe(3)
  expect(result.evidence).toEqual({ confirmed: 0, observed: 0, guess: 0, unsure: 2, facts: 1 })
})

const nextCases: [string, ReturnType<typeof read>, QuestionId | undefined, string | undefined][] = [
  ['the resume position', read({}, ['need.caring'], 'food.cuisines'), 'food.cuisines', 'resume'],
  ['past an answered resume position', read({ 'food.cuisines': list() }, [], 'food.cuisines'), 'food.restaurants', 'resume'],
  ['back to a skipped question of the resumed section', read({ 'food.dining': list() }, [], 'food.dining'), 'food.favorites', 'resume'],
  ['a flag once the resumed section is complete',
    read({ 'basic.relationship': list(null), 'basic.duration': list(null), 'basic.distance': list(null), 'basic.ageRange': list(null) },
      ['need.caring'], 'basic.ageRange'), 'need.caring', 'flagged'],
  ['a flagged question without an answer', read({}, ['food.dislikes']), 'food.dislikes', 'flagged'],
  ['a flagged guess', read({ 'food.dislikes': list('guess') }, ['food.dislikes']), 'food.dislikes', 'flagged'],
  ['a flagged boundary that was only noticed', read({ 'habit.boundaries': list('observed') }, ['habit.boundaries']), 'habit.boundaries', 'flagged'],
  ['past a flag that is settled', read({ 'food.dislikes': list() }, ['food.dislikes']), 'need.underStress', 'next'],
  ['the first unanswered question', read({ 'need.underStress': list('guess') }), 'need.asksForSupport', 'next'],
  ['a guess when everything is answered', read(all('confirmed', { 'food.dislikes': list('guess') })), 'food.dislikes', 'confirm'],
  ['nothing when everything is settled', read(all('confirmed')), undefined, undefined],
]
test.each(nextCases)('offers %s', (_, result, id, reason) => {
  expect(result.next?.question.id).toBe(id)
  expect(result.next?.reason).toBe(reason)
})

test('dates are sorted by the next local occurrence and carry no birth year', () => {
  const { dates } = read({
    'date.birthday': date(12, 23, 1998),
    'date.anniversary': date(12, 24),
    'date.other': { value: { type: 'dates', entries: [
      { label: 'Leap day', month: 2, day: 29, year: 2024 }, { label: 'New Year', month: 1, day: 1, year: null },
    ] }, source: null },
  })
  expect(dates).toEqual([
    { questionId: 'date.anniversary', label: null, on: new Date(2026, 11, 24), days: 0 },
    { questionId: 'date.other', label: 'New Year', on: new Date(2027, 0, 1), days: 8 },
    { questionId: 'date.other', label: 'Leap day', on: new Date(2027, 1, 28), days: 66 },
    { questionId: 'date.birthday', label: null, on: new Date(2027, 11, 23), days: 364 },
  ])
})
