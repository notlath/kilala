import type { AnswerValue, QuestionId, Source } from '../catalog'
import type { MessageKey } from '../i18n'
import type { AnswerMap } from '../store/records'
import type { InsightsMessageKey } from './messages'

// Flags are questions the guest wants to ask. They say nothing about the partner.
export type RecommendationProfile = { answers: AnswerMap; flags: readonly QuestionId[] }
export type RecommendationContext = { referenceDate: number }

export type Recommendation = {
  id: string
  category: 'support' | 'discovery'
  title: InsightsMessageKey
  because: { questionId: QuestionId; value: AnswerValue; source: Source | null }[]
  warnings: InsightsMessageKey[]
} & ({ kind: 'action'; body: InsightsMessageKey } | { kind: 'ask'; prompt: MessageKey | InsightsMessageKey })

export type CategoryRules = (profile: RecommendationProfile, context: RecommendationContext) => Recommendation[]
