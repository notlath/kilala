import { expect, test } from 'vitest'
import { createTranslator, messages, type MessageKey } from '.'

const placeholders = (text: string): string[] => text.match(/\{\w+\}/g) ?? []

test('Taglish uses only placeholders the English message defines', () => {
  const unknown = Object.entries(messages.fil).filter(([key, text]) =>
    !placeholders(text).every(name => messages.en[key as MessageKey].includes(name)))
  expect(unknown).toEqual([])
})

test('pronouns change wording only and a nickname is inserted verbatim', () => {
  const body = (pronouns: 'she' | 'he' | 'they' | null) =>
    createTranslator('en', { nickname: '$& {them}', pronouns })('support.timeAlone.body')
  expect(body('she')).toContain('Let her know')
  expect(body('he')).toContain('Let him know')
  expect(body(null)).toBe(body('they'))
  expect(createTranslator('en', { nickname: '$& {them}', pronouns: null })('support.timeAlone.title'))
    .toBe('Give $& {them} a little room')
})
