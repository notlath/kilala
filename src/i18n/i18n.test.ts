import { expect, test } from 'vitest'
import { questions } from '../catalog'
import { insightsMessages } from '../recommend/messages'
import { createTranslator, messages } from '.'
import { formatCalendarDate, formatDay, formatDaysAway, monthNames } from './format'

type MessageArea = { en: Record<string, string>; fil: Record<string, string> }
type NamedArea = { file: string; area: MessageArea }

const placeholders = (text: string): string[] => text.match(/\{\w+\}/g) ?? []
const namedAreas = (): NamedArea[] => {
  const modules = import.meta.glob<Record<string, unknown>>(['./*.ts', '!./index.ts', '!./*.test.ts'], { eager: true })
  return Object.entries(modules).flatMap(([file, module]) =>
    Object.values(module)
      .filter((value): value is MessageArea => Boolean(value && typeof value === 'object' && 'en' in value && 'fil' in value))
      .map(area => ({ file: file.replace('./', ''), area })))
}
const areas = (): MessageArea[] => namedAreas().map(({ area }) => area)

test('every area including on-demand ones has complete, non-empty en and fil keys', () => {
  const found = namedAreas()
  expect(found.map(({ file }) => file)).toEqual(expect.arrayContaining([
    'activities.ts', 'communicationRules.ts', 'dateIdeas.ts', 'discovery.ts', 'giftIdeas.ts',
    'insights.ts', 'plan.ts', 'self.ts', 'starters.ts', 'support.ts', 'todayDetails.ts', 'us.ts',
  ]))
  for (const { file, area } of found) {
    expect(Object.keys(area.fil).sort(), file).toEqual(Object.keys(area.en).sort())
    for (const [key, text] of [...Object.entries(area.en), ...Object.entries(area.fil)]) {
      expect(text.trim().length, `${file}:${key}`).toBeGreaterThan(0)
    }
  }
})

test('Taglish uses only placeholders the English message defines and keeps every non-pronoun placeholder', () => {
  const unknown = areas().flatMap(area => Object.entries(area.fil).filter(([key, text]) =>
    !placeholders(text).every(name => area.en[key]?.includes(name))))
  expect(unknown).toEqual([])

  // {them} is English-only because Filipino niya/siya/kanya are already gender-neutral.
  const missing = namedAreas().flatMap(({ file, area }) =>
    Object.entries(area.en).flatMap(([key, text]) =>
      placeholders(text)
        .filter(name => name !== '{them}' && !area.fil[key]?.includes(name))
        .map(name => `${file}:${key} missing ${name}`)))
  expect(missing).toEqual([])
})

test('no recommendation or guidance text uses forbidden claim words, gendered Taglish pronouns, or the old product name', () => {
  const guidanceFiles = new Set([
    'activities.ts', 'communicationRules.ts', 'dateIdeas.ts', 'discovery.ts', 'giftIdeas.ts',
    'insights.ts', 'plan.ts', 'starters.ts', 'support.ts', 'today.ts', 'us.ts',
  ])
  const forbiddenEn = /\b(will|guarantee|always|never|type|style|primary)\b/i
  const forbiddenFil = /\b(will|guarantee|always|never|type|style|primary|sigurado|garantiya|palagi|laging|hinding-hindi)\b/i
  const genderedFil = /\b(he|she|him|her|his)\b/i

  for (const { file, area } of namedAreas()) {
    for (const [key, text] of Object.entries(area.en)) {
      expect(text, `${file}:${key}`).not.toMatch(/\bCMPTBL\b/i)
      if (guidanceFiles.has(file)) expect(text, `${file}:${key}`).not.toMatch(forbiddenEn)
    }
    for (const [key, text] of Object.entries(area.fil)) {
      expect(text, `${file}:${key}`).not.toMatch(/\bCMPTBL\b/i)
      if (guidanceFiles.has(file)) expect(text, `${file}:${key}`).not.toMatch(forbiddenFil)
      if (!key.startsWith('pronouns.')) expect(text, `${file}:${key}`).not.toMatch(genderedFil)
    }
  }
})

test('navigation landmark and document title are localized in Taglish', () => {
  const en = createTranslator('en')
  const fil = createTranslator('fil')
  expect(fil('nav.label')).not.toBe(en('nav.label'))
  expect(fil('shell.title')).not.toBe(en('shell.title'))
  expect(fil('shell.title')).toContain('Kilala')
  expect(en('shell.title')).toContain('Kilala')
})

test('relative days handle 0, 1, 2 and many naturally in English and Taglish', () => {
  expect([0, 1, 2, 7].map(days => formatDaysAway('en', days))).toEqual(['today', 'tomorrow', 'in 2 days', 'in 7 days'])
  expect([0, 1, 2, 7].map(days => formatDaysAway('fil', days))).toEqual(['ngayong araw', 'bukas', 'sa 2 araw', 'sa 7 araw'])
  expect(monthNames('fil')).toHaveLength(12)
  expect(monthNames('fil')[0]).toBe('Enero')
  expect(monthNames('fil')[11]).toBe('Disyembre')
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
