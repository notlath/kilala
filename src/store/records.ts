import { randomId } from '../plans/ids'
import type { AiPlan } from '../plans/readPlan'
import type { QuestionId, Role } from '../catalog'
import type { AnswerContent } from '../catalog/validate'
import type { Locale, Pronouns } from '../i18n'
import { budgetBands, timeBands, type BudgetBand, type TimeBand } from '../recommend/catalog/types'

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
// What the guest can spend and how long they have. Null filters nothing.
export type PlanFilters = { budget: BudgetBand | null; time: TimeBand | null }
export type FiltersSetting = { key: `filters:${string}`; value: PlanFilters }
export type AllowanceSetting = { key: 'allowance'; value: { day: string; id: string } }
export function validAllowance(value: AllowanceSetting['value']) {
  return typeof value?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.day)
    && typeof value.id === 'string' && randomId.test(value.id)
}
// Present while AI plans are on. Each time they are turned on the value is new, so a request from before cannot save.
// deleted holds the ID of the last deleted plan for each idea.
export type AiSetting = { key: 'aiPlans'; value: string; deleted?: Record<string, string> }
export type SavedPlan = {
  profileId: string
  ideaId: string
  id: string
  language: Locale
  model: string
  promptVersion: number
  revisions: Partial<Record<QuestionId, number>>
  plan: AiPlan
}
// Why Kilala deleted the plan for each idea, kept until the guest dismisses the explanation.
export type RemovedPlans = Record<string, 'limits' | 'unsuitable'>
export type RemovedSetting = { key: 'removedPlans'; value: RemovedPlans }
export type Setting = AiSetting | RemovedSetting | AllowanceSetting | LocaleSetting | ResumeSetting | ClearedSetting | FiltersSetting

export const noFilters: PlanFilters = { budget: null, time: null }

export function filtersKey(profileId: string): FiltersSetting['key'] {
  return `filters:${profileId}`
}

export function validFilters(value: PlanFilters | null) {
  return value !== null && [null, ...budgetBands].includes(value.budget) && [null, ...timeBands].includes(value.time)
}

export function clearedKey(profileId: string, questionId: QuestionId): ClearedSetting['key'] {
  return `cleared:${profileId}:${questionId}`
}

export type AnswerMap = Partial<Record<QuestionId, Answer>>
// Flags are the partner questions on the ask-list, kept apart from answers.
// answers are about the partner. Self-reports stay apart, so nothing that reads partner answers can include them.
export type Guest = { partner: Profile; answers: AnswerMap; self: AnswerMap; flags: QuestionId[]; filters: PlanFilters; aiToken?: string; plans?: SavedPlan[]; deletedPlans?: AiSetting['deleted']; removedPlans?: RemovedPlans }

// Derived from the partner ID, so every tab names the same self profile before any of them has stored it.
export function selfProfile(partnerId: string): Profile {
  return { id: partnerId + selfSuffix, role: 'self', nickname: '', pronouns: null }
}

// The partner profile that proves the workspace still exists.
export function workspaceProfileId(subject: Profile) {
  return subject.role === 'self' ? subject.id.slice(0, -selfSuffix.length) : subject.id
}
