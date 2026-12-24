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
// A guess still needs asking. Anything the guest saw or was told can come off the ask-list.
export function isResolved(answer: Answer | undefined) {
  return answer !== undefined && answer.source !== 'guess'
}

export type AskListItem = { profileId: string; questionId: QuestionId }
export type LocaleSetting = { key: 'locale'; value: Locale }
// The question to reopen while a section is unfinished. It never holds draft text.
export type ResumeSetting = { key: 'resume'; value: QuestionId }
// The last revision of a cleared answer. Its replacement counts on from here, so an older tab cannot match it.
export type ClearedSetting = { key: `cleared:${string}`; value: number }
export type Setting = LocaleSetting | ResumeSetting | ClearedSetting

export function clearedKey(profileId: string, questionId: QuestionId): ClearedSetting['key'] {
  return `cleared:${profileId}:${questionId}`
}

export type AnswerMap = Partial<Record<QuestionId, Answer>>
// Flags are the questions on the ask-list. They are kept apart from answers.
export type Guest = { partner: Profile; answers: AnswerMap; flags: QuestionId[] }
