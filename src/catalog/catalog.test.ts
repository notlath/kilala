import { expect, test } from 'vitest'
import { findQuestion, questions } from '.'
import { validateDraft } from './validate'

const underStress = findQuestion('need.underStress')
const draft = { value: { type: 'multi' as const, options: ['timeAlone'] }, source: 'confirmed' as const, note: '' }

test('question IDs are unique and no section exceeds eight questions', () => {
  expect(new Set(questions.map(question => question.id)).size).toBe(questions.length)
  expect(questions.filter(({ section }) => questions.filter(other => other.section === section).length > 8)).toEqual([])
})

test('need.underStress keeps the documented policy and six stable option IDs', () => {
  expect(underStress).toMatchObject({ type: 'multi', sourcePolicy: 'confirmFirst', factor: 3 })
  expect(underStress.options.map(option => option.id)).toEqual([
    'listen', 'practicalHelp', 'advice', 'timeAlone', 'comfort', 'distraction',
  ])
})

test('a complete draft is normalized to catalog order with a trimmed note', () => {
  expect(validateDraft(underStress, 'partner', {
    value: { type: 'multi', options: ['timeAlone', 'listen', 'timeAlone'] },
    source: 'observed',
    note: '  After exams ',
  })).toEqual({
    valid: true,
    content: { value: { type: 'multi', options: ['listen', 'timeAlone'] }, source: 'observed', note: 'After exams' },
  })
})

test.each([
  ['no value', { ...draft, value: null }, ['value-required']],
  ['no selected option', { ...draft, value: { type: 'multi' as const, options: [] } }, ['value-required']],
  ['display text instead of an ID', { ...draft, value: { type: 'multi' as const, options: ['Time alone first'] } }, ['value-unknown']],
  ['no source', { ...draft, source: null }, ['source-required']],
  ['a note over 280 characters', { ...draft, note: 'x'.repeat(281) }, ['note-too-long']],
  ['nothing filled in', { value: null, source: null, note: '' }, ['value-required', 'source-required']],
])('rejects a draft with %s', (_, invalid, issues) => {
  expect(validateDraft(underStress, 'partner', invalid)).toEqual({ valid: false, issues })
})

test('self-reports and factual questions take no partner source', () => {
  expect(validateDraft(underStress, 'self', { ...draft, source: null }).valid).toBe(true)
  expect(validateDraft(underStress, 'self', draft)).toEqual({ valid: false, issues: ['source-not-applicable'] })
  expect(validateDraft({ ...underStress, sourcePolicy: 'none' }, 'partner', draft))
    .toEqual({ valid: false, issues: ['source-not-applicable'] })
})
