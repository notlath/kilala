import type { AnswerValue, QuestionId, Source } from '../catalog'
import type { MessageKey } from '../i18n'
import type { AnswerMap } from '../store/records'
import type { BudgetBand, TimeBand } from './catalog/types'
import type { InsightsMessageKey } from './messages'

// Flags are questions the guest wants to ask. They say nothing about the partner.
export type RecommendationProfile = { answers: AnswerMap; flags: readonly QuestionId[] }
// Budget is a ceiling and time is what is available. Left out, neither filters anything.
export type RecommendationContext = { referenceDate: number; budget?: BudgetBand | null; time?: TimeBand | null }
export type RecommendationCategory = 'communication' | 'support' | 'activities' | 'dates' | 'gifts' | 'discovery'

export type Reason = {
  questionId: QuestionId
  value: AnswerValue
  source: Source | null
  stale?: boolean
}

export type Recommendation = {
  id: string
  category: RecommendationCategory
  title: MessageKey | InsightsMessageKey
  because: Reason[]
  warnings: InsightsMessageKey[]
  values?: Record<string, string>
} & (
  | { kind: 'action'; body: InsightsMessageKey }
  | { kind: 'ask'; prompt: MessageKey | InsightsMessageKey; questionId?: QuestionId }
)

export type SupportNotice = {
  id: string
  title: InsightsMessageKey
  body: InsightsMessageKey
}

export type CategoryRules = (profile: RecommendationProfile, context: RecommendationContext) => Recommendation[]
