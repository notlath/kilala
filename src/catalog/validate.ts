import type { AnswerValue, CalendarDate, QuestionDefinition, Role, Source } from './types'

const noteLimit = 280
const textLimit = 280
const entryLimit = 60
const entryCountLimit = 20
export const namedDateLimit = 10

// Date parts stay as typed until validation, so an incomplete or mistyped date can be corrected.
export type DateDraft = { month: string; day: string; year: string }
export const blankDate: DateDraft = { month: '', day: '', year: '' }
export type NamedDateDraft = { label: string } & DateDraft
export type DraftValue =
  | Exclude<AnswerValue, { type: 'date' | 'dates' }>
  | { type: 'date' } & DateDraft
  | { type: 'dates'; entries: NamedDateDraft[] }
export type AnswerDraft = { value: DraftValue | null; source: Source | null; note: string }
export type AnswerContent = { value: AnswerValue; source: Source | null; note: string }
export type ValueIssue =
  | 'value-required'
  | 'value-unknown'
  | 'text-too-long'
  | 'entry-too-long'
  | 'too-many-entries'
  | 'label-required'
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
  if (value.type === 'date') return { value: { type: 'date', ...typedDate(value) }, source, note }
  if (value.type !== 'dates') return { value, source, note }
  const entries = value.entries.map(entry => ({ label: entry.label, ...typedDate(entry) }))
  return { value: { type: 'dates', entries }, source, note }
}

function typedDate({ month, day, year }: CalendarDate): DateDraft {
  return { month: String(month), day: String(day), year: year === null ? '' : String(year) }
}

export function takesSource(question: QuestionDefinition, role: Role) {
  return role === 'partner' && question.sourcePolicy !== 'none'
}

// A confirmedOnly answer still needs asking when it was only observed.
export function needsAsking(question: QuestionDefinition, source: Source | null) {
  return source === 'guess' || (source === 'observed' && question.sourcePolicy === 'confirmedOnly')
}

// The guest answered, but the answer says nothing about the person.
export function isUnsure(value: AnswerValue) {
  return value.type === 'single' && value.option === 'notSure'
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
  if (question.type === 'date' && value.type === 'date') {
    const date = readDate(value)
    return typeof date === 'string' ? date : { type: 'date', ...date }
  }
  if (question.type === 'dates' && value.type === 'dates') {
    const rows = value.entries.map(readNamedDate).filter(row => row !== null)
    const issue = rows.find(row => typeof row === 'string')
    if (issue) return issue
    if (rows.length > namedDateLimit) return 'too-many-entries'
    const entries = rows.filter(row => typeof row !== 'string')
    return entries.length ? { type: 'dates', entries } : 'value-required'
  }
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

// Null for a row left blank, which is dropped.
export function readNamedDate(typed: NamedDateDraft) {
  const label = typed.label.trim()
  const date = readDate(typed)
  if (!label) return date === 'value-required' ? null : 'label-required'
  if (isEntryTooLong(label)) return 'entry-too-long'
  if (typeof date === 'string') return date === 'value-required' ? 'date-invalid' : date
  return { label, ...date }
}

function readDate(typed: DateDraft): CalendarDate | ValueIssue {
  const [month, day, year] = [typed.month.trim(), typed.day.trim(), typed.year.trim()]
  if (!month && !day && !year) return 'value-required'
  if (year && !/^[1-9]\d{3}$/.test(year)) return 'year-invalid'
  if (![month, day].every(part => /^\d{1,2}$/.test(part))) return 'date-invalid'
  // Without a year, a leap year keeps February 29 valid.
  const date = new Date(Date.UTC(Number(year || 2000), Number(month) - 1, Number(day)))
  if (date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return 'date-invalid'
  return { month: Number(month), day: Number(day), year: year ? Number(year) : null }
}

function sourceIssue(question: QuestionDefinition, role: Role, source: Source | null) {
  if (!takesSource(question, role)) return source ? 'source-not-applicable' as const : null
  if (!source) return 'source-required' as const
  return question.sources && !question.sources.includes(source) ? 'source-not-accepted' as const : null
}
