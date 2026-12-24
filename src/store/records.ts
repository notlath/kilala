import type { QuestionId, Role } from '../catalog'
import type { AnswerContent } from '../catalog/validate'
import type { Locale, Pronouns } from '../i18n'

export const nicknameLimit = 60
const selfSuffix = ':self'

export type Workspace = { id: string; createdAt: number }
// Nickname and pronouns are display settings, not answers, so no recommendation can read them.
// The self profile has no nickname. It is stored with the first self-report.
export type Profile = { id: string; role: Role; nickname: string; pronouns: Pronouns | null }
export type Answer = AnswerContent & {
  profileId: string
  questionId: QuestionId
  revision: number
  updatedAt: number
}

export type AskListItem = { profileId: string; questionId: QuestionId }
export type LocaleSetting = { key: 'locale'; value: Locale }
// The question to reopen while a section is unfinished. It never holds draft text.
// Me keeps its own place.
export type ResumeSetting = { key: 'resume'; value: QuestionId } | { key: 'resume:self'; value: QuestionId }
// The last revision of a cleared answer. Its replacement counts on from here, so an older tab cannot match it.
export type ClearedSetting = { key: `cleared:${string}`; value: number }
export type Setting = LocaleSetting | ResumeSetting | ClearedSetting

export function clearedKey(profileId: string, questionId: QuestionId): ClearedSetting['key'] {
  return `cleared:${profileId}:${questionId}`
}

export type AnswerMap = Partial<Record<QuestionId, Answer>>
// Flags are the partner questions on the ask-list, kept apart from answers.
// answers are about the partner. Self-reports stay apart, so nothing that reads partner answers can include them.
export type Guest = { partner: Profile; answers: AnswerMap; self: AnswerMap; flags: QuestionId[] }

// Derived from the partner ID, so every tab names the same self profile before any of them has stored it.
export function selfProfile(partnerId: string): Profile {
  return { id: partnerId + selfSuffix, role: 'self', nickname: '', pronouns: null }
}

// The partner profile that proves the workspace still exists.
export function workspaceProfileId(subject: Profile) {
  return subject.role === 'self' ? subject.id.slice(0, -selfSuffix.length) : subject.id
}
