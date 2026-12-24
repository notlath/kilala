import type { AnswerValue, QuestionDefinition, Role, Source } from './types'

const noteLimit = 280
const textLimit = 280
const entryLimit = 60
const entryCountLimit = 20

// Date parts stay as typed until validation, so an incomplete or mistyped date can be corrected.
export type DraftValue =
  | Exclude<AnswerValue, { type: 'date' }>
  | { type: 'date'; month: string; day: string; year: string }
export type AnswerDraft = { value: DraftValue | null; source: Source | null; note: string }
export type AnswerContent = { value: AnswerValue; source: Source | null; note: string }
export type ValueIssue =
  | 'value-required'
  | 'value-unknown'
  | 'text-too-long'
  | 'entry-too-long'
  | 'too-many-entries'
  | 'date-invalid'
  | 'year-invalid'
export type DraftIssue =
  | ValueIssue
  | 'source-required'
  | 'source-not-applicable'
  | 'source-not-accepted'
  | 'note-too-long'

export function validateDraft(question: QuestionDefinition, role: Role, draft: AnswerDraft):
  | { valid: true; content: AnswerContent }
  | { valid: false; issues: DraftIssue[] } {
  const value = draft.value ? readValue(question, draft.value) : 'value-required'
  const note = draft.note.trim()
  const issues = [
    typeof value === 'string' ? value : null,
    sourceIssue(question, role, draft.source),
    note.length > noteLimit ? 'note-too-long' as const : null,
  ].filter(issue => issue !== null)
  if (typeof value === 'string' || issues.length) return { valid: false, issues }
  return { valid: true, content: { value, source: draft.source, note } }
}

export function draftFrom(answer?: AnswerContent): AnswerDraft {
  if (!answer) return { value: null, source: null, note: '' }
  const { value, source, note } = answer
  if (value.type !== 'date') return { value, source, note }
  const year = value.year === null ? '' : String(value.year)
  return { value: { type: 'date', month: String(value.month), day: String(value.day), year }, source, note }
}

export function takesSource(question: QuestionDefinition, role: Role) {
  return role === 'partner' && question.sourcePolicy !== 'none'
}

export function isEntryTooLong(entry: string) {
  return entry.trim().length > entryLimit
}

function readValue(question: QuestionDefinition, value: DraftValue): AnswerValue | ValueIssue {
  if (question.type === 'single' && value.type === 'single') {
    if (value.option !== null) return question.options.some(option => option.id === value.option)
      ? { type: 'single', option: value.option }
      : 'value-unknown'
    if (value.custom === undefined) return 'value-required'
    if (!question.custom) return 'value-unknown'
    const custom = readText(value.custom)
    return typeof custom === 'string' ? custom : { type: 'single', option: null, custom: custom.text }
  }
  if (question.type === 'multi' && value.type === 'multi') {
    const options = question.options.map(option => option.id).filter(id => value.options.includes(id))
    if (!value.options.every(id => options.includes(id))) return 'value-unknown'
    const custom = readEntries(value.custom ?? [])
    if (typeof custom === 'string') return custom
    if (custom.length && !question.custom) return 'value-unknown'
    if (!options.length && !custom.length) return 'value-required'
    return { type: 'multi', options, ...(custom.length ? { custom } : {}) }
  }
  if (question.type === 'text' && value.type === 'text') {
    const text = readText(value.text)
    return typeof text === 'string' ? text : { type: 'text', text: text.text }
  }
  if (question.type === 'list' && value.type === 'list') {
    const entries = readEntries(value.entries)
    if (typeof entries === 'string') return entries
    return entries.length ? { type: 'list', entries } : 'value-required'
  }
  if (question.type === 'date' && value.type === 'date') return readDate(value)
  return 'value-unknown'
}

function readText(typed: string): { text: string } | ValueIssue {
  const text = typed.trim()
  if (!text) return 'value-required'
  return text.length > textLimit ? 'text-too-long' : { text }
}

function readEntries(typed: string[]): string[] | ValueIssue {
  const entries = [...new Set(typed.map(entry => entry.trim()).filter(Boolean))]
  if (entries.some(isEntryTooLong)) return 'entry-too-long'
  return entries.length > entryCountLimit ? 'too-many-entries' : entries
}

function readDate(typed: { month: string; day: string; year: string }): AnswerValue | ValueIssue {
  const [month, day, year] = [typed.month.trim(), typed.day.trim(), typed.year.trim()]
  if (!month && !day && !year) return 'value-required'
  if (year && !/^[1-9]\d{3}$/.test(year)) return 'year-invalid'
  if (![month, day].every(part => /^\d{1,2}$/.test(part))) return 'date-invalid'
  // Without a year, a leap year keeps February 29 valid.
  const date = new Date(Date.UTC(Number(year || 2000), Number(month) - 1, Number(day)))
  if (date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return 'date-invalid'
  return { type: 'date', month: Number(month), day: Number(day), year: year ? Number(year) : null }
}

function sourceIssue(question: QuestionDefinition, role: Role, source: Source | null) {
  if (!takesSource(question, role)) return source ? 'source-not-applicable' as const : null
  if (!source) return 'source-required' as const
  return question.sources && !question.sources.includes(source) ? 'source-not-accepted' as const : null
}
