import type { AnswerValue, QuestionDefinition, Role, Source } from './types'

export const noteLimit = 280

export type AnswerDraft = { value: AnswerValue | null; source: Source | null; note: string }
export type AnswerContent = AnswerDraft & { value: AnswerValue }
export type DraftIssue =
  | 'value-required'
  | 'value-unknown'
  | 'source-required'
  | 'source-not-applicable'
  | 'note-too-long'

export function validateDraft(question: QuestionDefinition, role: Role, draft: AnswerDraft):
  | { valid: true; content: AnswerContent }
  | { valid: false; issues: DraftIssue[] } {
  const chosen = draft.value?.options ?? []
  const options = question.options.map(option => option.id).filter(id => chosen.includes(id))
  const note = draft.note.trim()
  const issues = [
    chosen.length ? null : 'value-required' as const,
    chosen.every(id => options.includes(id)) ? null : 'value-unknown' as const,
    sourceIssue(question, role, draft.source),
    note.length > noteLimit ? 'note-too-long' as const : null,
  ].filter(issue => issue !== null)
  if (issues.length) return { valid: false, issues }
  return { valid: true, content: { value: { type: question.type, options }, source: draft.source, note } }
}

function sourceIssue(question: QuestionDefinition, role: Role, source: Source | null) {
  const applicable = role === 'partner' && question.sourcePolicy !== 'none'
  if (applicable && !source) return 'source-required' as const
  if (!applicable && source) return 'source-not-applicable' as const
  return null
}
