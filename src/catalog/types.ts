import type { MessageKey } from '../i18n'

export type Role = 'self' | 'partner'
export type Source = 'confirmed' | 'observed' | 'guess'

// What a recommendation may do with an unconfirmed answer. 'none' marks a factual question that takes no source.
export type SourcePolicy = 'none' | 'act' | 'confirmFirst' | 'confirmedOnly'

// One member per response type. Values hold stable option IDs, never display text.
export type AnswerValue = { type: 'multi'; options: string[] }

export type QuestionDefinition = {
  id: string
  section: 'needs'
  type: AnswerValue['type']
  sourcePolicy: SourcePolicy
  factor: number | null
  title: MessageKey
  ask: MessageKey
  options: readonly { id: string; label: MessageKey }[]
}
