import type { MessageKey } from '../i18n'

export type Role = 'self' | 'partner'
export type Source = 'confirmed' | 'observed' | 'guess'

// What a recommendation may do with an unconfirmed answer. 'none' marks a factual question that takes no source.
export type SourcePolicy = 'none' | 'act' | 'confirmFirst' | 'confirmedOnly'

// The year is optional, so a birthday or occasion never needs an age.
export type CalendarDate = { month: number; day: number; year: number | null }

// One member per response type. Options are stable IDs. Custom text is the user's own words and never an ID.
export type AnswerValue =
  | { type: 'single'; option: string | null; custom?: string }
  | { type: 'multi'; options: string[]; custom?: string[] }
  | { type: 'text'; text: string }
  | { type: 'list'; entries: string[] }
  | { type: 'date' } & CalendarDate
  | { type: 'dates'; entries: ({ label: string } & CalendarDate)[] }

export type SectionId =
  | 'basics' | 'communication' | 'food' | 'entertainment' | 'lifestyle' | 'gifts' | 'needs' | 'habits' | 'dates'
  | 'learn'
export type SectionDefinition = { id: SectionId; title: MessageKey; order: number }

export type QuestionDefinition = {
  id: string
  section: SectionId
  sourcePolicy: SourcePolicy
  // The only sources this question accepts. Leave it out to accept all three.
  sources?: readonly Source[]
  factor: number | null
  title: MessageKey
  ask: MessageKey
  noteHint?: MessageKey
  projectionCheck?: boolean
} & (
  | { type: 'single' | 'multi'; options: readonly { id: string; label: MessageKey }[]; custom: boolean }
  | { type: 'text' | 'list' | 'date' | 'dates' }
)
