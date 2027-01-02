import { expect, test } from 'vitest'
import type { QuestionId, Source } from '../catalog'
import { noFilters, type Answer, type Guest, type SavedPlan } from '../store/records'
import { isOutdated, settlePlans } from './settle'

type Row = [QuestionId, string[], Source, revision: number, note?: string]
const walk = 'date.sunsetWalk'

function guest(rows: Row[], revisions: SavedPlan['revisions'] = { 'life.hobbies': 1 }): Guest {
  return {
    partner: { id: 'partner', role: 'partner', nickname: 'Mika', pronouns: null }, self: {}, flags: [], filters: noFilters,
    answers: Object.fromEntries(rows.map(([questionId, entries, source, revision, note = '']): [QuestionId, Answer] =>
      [questionId, { profileId: 'partner', questionId, value: { type: 'list', entries }, source, revision, note, updatedAt: 1 }])),
    plans: [{
      profileId: 'partner', ideaId: walk, id: 'plan', language: 'en', model: 'fake', promptVersion: 1, revisions,
      plan: { introduction: 'Walk.', steps: [], prepare: [], personalTouch: '', backup: '' },
    }],
  }
}

const hobby: Row = ['life.hobbies', ['Walking'], 'confirmed', 1]
const settle = (before: Row[], after: Row[]) => {
  const next = settlePlans(guest(before), guest(after))
  const [plan] = next.plans!
  return plan ? isOutdated(plan, next.answers) ? 'outdated' : 'current' : next.removedPlans![walk]
}

test.each<[string, Row[], Row[], string]>([
  ['an unused answer', [hobby], [hobby, ['ent.music', ['Jazz'], 'confirmed', 1]], 'current'],
  ['only the note', [hobby], [['life.hobbies', ['Walking'], 'confirmed', 2, 'New']], 'current'],
  ['a used answer', [hobby], [['life.hobbies', ['Walking', 'Chess'], 'confirmed', 2]], 'outdated'],
  ['the source to observed', [hobby], [['life.hobbies', ['Walking'], 'observed', 2]], 'outdated'],
  ['the source to a guess', [hobby], [['life.hobbies', ['Walking'], 'guess', 2]], 'unsuitable'],
  ['the matching entry away', [hobby], [['life.hobbies', ['Chess'], 'confirmed', 2]], 'unsuitable'],
  ['a cleared answer', [hobby], [], 'unsuitable'],
  ['a new boundary', [hobby], [hobby, ['habit.boundaries', ['No photos'], 'guess', 1]], 'limits'],
  ['a new uncomfortable topic', [hobby], [hobby, ['comm.uncomfortable', ['Salary'], 'guess', 1]], 'limits'],
  ['a new dislike', [hobby], [hobby, ['food.dislikes', ['Okra'], 'guess', 1]], 'limits'],
  ['a removed restriction', [hobby, ['food.restrictions', ['Peanuts'], 'confirmed', 1]], [hobby], 'limits'],
  ['the order and capitals of a limit', [hobby, ['habit.boundaries', ['No photos', 'Crowds'], 'confirmed', 1]],
    [hobby, ['habit.boundaries', ['crowds', 'No photos'], 'confirmed', 2]], 'current'],
  ['only the note of a restriction', [hobby, ['food.restrictions', ['Peanuts'], 'confirmed', 1]],
    [hobby, ['food.restrictions', ['Peanuts'], 'confirmed', 2, 'New']], 'current'],
])('changing %s', (_, before, after, expected) => {
  expect(settle(before, after)).toBe(expected)
})

test('editing the note keeps an outdated plan outdated', () => {
  const before = guest([['life.hobbies', ['Walking', 'Chess'], 'confirmed', 2]])
  const after = settlePlans(before, guest([['life.hobbies', ['Walking', 'Chess'], 'confirmed', 3, 'New']]))
  expect(isOutdated(after.plans![0], after.answers)).toBe(true)
})

test('filters do not remove a plan, and earlier explanations stay', () => {
  const before = { ...guest([hobby]), filters: { budget: 'free', time: 'oneHour' } as const, removedPlans: { 'date.other': 'limits' } as const }
  const after = settlePlans(before, before)
  expect(after.plans).toHaveLength(1)
  expect(after.removedPlans).toEqual(before.removedPlans)
})
