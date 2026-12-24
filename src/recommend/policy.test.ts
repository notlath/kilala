import { expect, test } from 'vitest'
import type { AnswerValue, QuestionId, Source } from '../catalog'
import type { Answer } from '../store/records'
import { allowedQuestionIds, evaluatePolicy, isStale, readAnswer } from './policy'

const referenceDate = Date.UTC(2026, 0, 15, 12, 0, 0)

function makeAnswer(
  questionId: QuestionId,
  value: AnswerValue,
  source: Source | null,
  updatedAt = referenceDate,
): Answer {
  return { profileId: 'partner-1', questionId, value, source, note: '', revision: 1, updatedAt }
}

test('calendar-month staleness handles normal years, leap years, and leap days accurately', () => {
  expect(isStale(Date.UTC(2025, 0, 15, 12, 0, 0), referenceDate)).toBe(false)
  expect(isStale(Date.UTC(2025, 0, 15, 11, 59, 59), referenceDate)).toBe(true)
  expect(isStale(Date.UTC(2025, 0, 14, 12, 0, 0), referenceDate)).toBe(true)

  // Leap year span (366 days from 2024-01-15 to 2025-01-15) is still exactly 12 calendar months, not stale.
  expect(isStale(Date.UTC(2024, 0, 15, 12, 0, 0), Date.UTC(2025, 0, 15, 12, 0, 0))).toBe(false)
  expect(isStale(Date.UTC(2024, 0, 15, 12, 0, 0), Date.UTC(2025, 0, 16, 12, 0, 0))).toBe(true)

  // Leap day saved on Feb 29, 2024 clamps to Feb 28, 2025.
  expect(isStale(Date.UTC(2024, 1, 29, 12, 0, 0), Date.UTC(2025, 1, 28, 12, 0, 0))).toBe(false)
  expect(isStale(Date.UTC(2024, 1, 29, 12, 0, 0), Date.UTC(2025, 2, 1, 12, 0, 0))).toBe(true)
})

test.each<[QuestionId, AnswerValue, Source | null, 'action' | 'ask', string[]]>([
  ['habit.myPart', { type: 'single', option: 'discussNow' }, null, 'action', []],
  ['comm.directness', { type: 'single', option: 'hints' }, 'confirmed', 'action', []],
  ['comm.directness', { type: 'single', option: 'hints' }, 'observed', 'action', ['recommendation.warning.observed']],
  ['comm.directness', { type: 'single', option: 'hints' }, 'guess', 'action', ['recommendation.warning.guess']],
  ['comm.preferredChannel', { type: 'single', option: 'inPerson' }, 'confirmed', 'action', []],
  ['comm.preferredChannel', { type: 'single', option: 'inPerson' }, 'observed', 'action', ['recommendation.warning.observed']],
  ['comm.preferredChannel', { type: 'single', option: 'inPerson' }, 'guess', 'ask', ['recommendation.warning.guess']],
  ['habit.boundaries', { type: 'list', entries: ['No surprise visits'] }, 'confirmed', 'action', []],
  ['habit.boundaries', { type: 'list', entries: ['No surprise visits'] }, 'observed', 'ask', ['recommendation.warning.observed']],
  ['habit.boundaries', { type: 'list', entries: ['No surprise visits'] }, 'guess', 'ask', ['recommendation.warning.guess']],
])('applies source policy for %s (%s) -> %s', (questionId, value, source, expectedKind, expectedWarnings) => {
  const result = evaluatePolicy([makeAnswer(questionId, value, source)], referenceDate)
  expect(result.kind).toBe(expectedKind)
  expect(result.warnings).toEqual(expectedWarnings)
  expect(result.because).toEqual([{ questionId, value, source }])
})

test('weakest source decides when several answers contribute, and stale answers are flagged in because', () => {
  const confirmed = makeAnswer('need.asksForSupport', { type: 'single', option: 'quiet' }, 'confirmed', Date.UTC(2024, 11, 1))
  const guess = makeAnswer('need.stressSigns', { type: 'list', entries: ['Skips meals'] }, 'guess', referenceDate)
  const result = evaluatePolicy([confirmed, guess], referenceDate)
  expect(result.kind).toBe('action')
  expect(result.source).toBe('guess')
  expect(result.warnings).toEqual(['recommendation.warning.guess'])
  expect(result.because).toEqual([
    { questionId: 'need.asksForSupport', value: confirmed.value, source: 'confirmed', stale: true },
    { questionId: 'need.stressSigns', value: guess.value, source: 'guess' },
  ])
})

test('allow-list excludes demographic, relationship-label and date questions', () => {
  const excluded: QuestionId[] = ['basic.relationship', 'basic.duration', 'basic.ageRange', 'date.birthday']
  for (const id of excluded) expect(allowedQuestionIds.has(id)).toBe(false)
  expect(readAnswer({ flags: [], answers: { 'comm.directness': makeAnswer('comm.directness', { type: 'single', option: 'hints' }, 'confirmed') } }, 'comm.directness')?.questionId)
    .toBe('comm.directness')
})
