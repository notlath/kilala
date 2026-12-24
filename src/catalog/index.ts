import type { MessageKey } from '../i18n'
import { needs } from './needs'
import type { QuestionDefinition, Source } from './types'

export type { AnswerValue, Role, Source } from './types'
export type QuestionId = (typeof needs)[number]['id']
export type Question = QuestionDefinition & { id: QuestionId }

export const questions: readonly Question[] = [...needs]

export const sources: readonly { id: Source; label: MessageKey }[] = [
  { id: 'confirmed', label: 'source.confirmed' },
  { id: 'observed', label: 'source.observed' },
  { id: 'guess', label: 'source.guess' },
]

export function findQuestion(id: QuestionId) {
  return questions.find(question => question.id === id)!
}
