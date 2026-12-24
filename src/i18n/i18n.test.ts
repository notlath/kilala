import { expect, test } from 'vitest'
import { questions } from '../catalog'
import { insightsMessages } from '../recommend/messages'
import { createTranslator, messages } from '.'
import { formatCalendarDate, formatDay, monthNames } from './format'

type MessageArea = { en: Record<string, string>; fil: Record<string, string> }

const placeholders = (text: string): string[] => text.match(/\{\w+\}/g) ?? []
const areas = (): MessageArea[] => {
  const modules = import.meta.glob<Record<string, unknown>>(['./*.ts', '!./index.ts', '!./*.test.ts'], { eager: true })
  return Object.values(modules)
    .flatMap(module => Object.values(module))
    .filter((value): value is MessageArea => Boolean(value && typeof value === 'object' && 'en' in value && 'fil' in value))
}

test('Taglish uses only placeholders the English message defines across all areas', () => {
  const unknown = areas().flatMap(area => Object.entries(area.fil).filter(([key, text]) =>
    !placeholders(text).every(name => area.en[key]?.includes(name))))
  expect(unknown).toEqual([])
})

test('pronouns change wording only and a nickname is inserted verbatim', () => {
  const body = (pronouns: 'she' | 'he' | 'they' | null) =>
    createTranslator('en', { nickname: '$& {them}', pronouns }, insightsMessages)('support.timeAlone.body')
  expect(body('she')).toContain('Let her know')
  expect(body('he')).toContain('Let him know')
  expect(body(null)).toBe(body('they'))
  expect(createTranslator('en', { nickname: '$& {them}', pronouns: null }, insightsMessages)('support.timeAlone.title'))
    .toBe('Give $& {them} a little room')
})

test('named values are inserted verbatim and never expanded again', () => {
  const t = createTranslator('en', { nickname: 'Mika', pronouns: null })
  expect(t('flow.position', { current: '{total}', total: '$& {nickname}' })).toBe('Question {total} of $& {nickname}')
})

test('no two areas define the same key', () => {
  const keys = areas().flatMap(area => Object.keys(area.en))
  expect(keys.length).toBeGreaterThan(Object.keys(messages.en).length)
  expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([])
})

test('dates follow the language and a missing year stays missing', () => {
  expect(formatCalendarDate('en', { month: 2, day: 29, year: null })).toBe('February 29')
  expect(formatCalendarDate('en', { month: 12, day: 5, year: 1998 })).toBe('December 5, 1998')
  expect(formatCalendarDate('fil', { month: 12, day: 5, year: null })).toContain('Disyembre')
  expect(formatDay('en', new Date(2026, 0, 15).getTime())).toBe('January 15, 2026')
  expect(monthNames('en')).toHaveLength(12)
  expect(monthNames('en')[0]).toBe('January')
})

test('projection and ask prompts keep nickname and ask text verbatim in both locales', () => {
  for (const locale of ['en', 'fil'] as const) {
    const t = createTranslator(locale, { nickname: 'Mika {question}', pronouns: 'she' })
    const ask = t('food.favorites.ask')
    expect(t('answer.prompt.guess', { question: ask })).toContain('Mika {question}')
    expect(t('answer.prompt.guess', { question: ask })).toContain(ask)
    expect(t('answer.projection')).toContain('Mika {question}')
  }
})

test('every catalog question renders cleanly in both locales for all pronouns', () => {
  for (const locale of ['en', 'fil'] as const) {
    for (const pronouns of ['she', 'he', 'they', null] as const) {
      const t = createTranslator(locale, { nickname: 'Mika', pronouns })
      for (const question of questions) {
        const texts = [
          t(question.title),
          t(question.ask),
          ...(question.noteHint ? [t(question.noteHint)] : []),
          ...('options' in question ? question.options.map(option => t(option.label)) : []),
        ]
        expect(texts.every(text => text.length > 0 && !/\{\w+\}/.test(text))).toBe(true)
      }
    }
  }
})
