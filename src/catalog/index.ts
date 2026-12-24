import type { MessageKey } from '../i18n'
import { basics } from './basics'
import { communication } from './communication'
import { dates } from './dates'
import { entertainment } from './entertainment'
import { food } from './food'
import { gifts } from './gifts'
import { habits } from './habits'
import { learn } from './learn'
import { lifestyle } from './lifestyle'
import { needs } from './needs'
import type { QuestionDefinition, Source } from './types'

export { sections } from './sections'
export type { AnswerValue, Role, SectionId, Source } from './types'

// Onboarding and Today open the first question, so need.underStress stays first. Sections set their own order.
const catalog = [
  ...needs, ...basics, ...communication, ...food, ...entertainment, ...lifestyle, ...gifts, ...habits, ...dates,
  ...learn,
] as const

export type QuestionId = (typeof catalog)[number]['id']
export type Question = QuestionDefinition & { id: QuestionId }

export const questions: readonly Question[] = catalog

export const sources: readonly { id: Source; label: MessageKey }[] = [
  { id: 'confirmed', label: 'source.confirmed' },
  { id: 'observed', label: 'source.observed' },
  { id: 'guess', label: 'source.guess' },
]

export function findQuestion<Id extends QuestionId>(id: Id) {
  return questions.find(question => question.id === id) as Question & Extract<(typeof catalog)[number], { id: Id }>
}
