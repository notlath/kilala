import type { QuestionId, Role } from '../catalog'
import type { AnswerContent } from '../catalog/validate'
import type { Locale, Pronouns } from '../i18n'

export const nicknameLimit = 60

export type Workspace = { id: string; createdAt: number }
// Nickname and pronouns are display settings, not answers, so no recommendation can read them.
export type Profile = { id: string; role: Role; nickname: string; pronouns: Pronouns | null }
export type Answer = AnswerContent & {
  profileId: string
  questionId: QuestionId
  revision: number
  updatedAt: number
}
export type AskListItem = { profileId: string; questionId: QuestionId }
export type LocaleSetting = { key: 'locale'; value: Locale }

export type AnswerMap = Partial<Record<QuestionId, Answer>>
export type Guest = { partner: Profile; answers: AnswerMap }
