export { dateIdeas, giftIdeas } from './catalog'
export { insightsMessages } from './messages'
export type { InsightsMessageKey } from './messages'
export { supportDefault, supportReferral } from './support'
import { activities } from './activities'
import { communication } from './communication'
import { buildDiscovery, conversationStarters, isEmptyProfile } from './discovery'
import { sortRecommendations } from './policy'
import { support } from './support'
import type { CategoryRules } from './types'

export type { Reason, Recommendation, RecommendationCategory, SupportNotice } from './types'

const categories = [communication, support, activities]

export const recommend: CategoryRules = (profile, context) => {
  const matched = categories.flatMap(rules => sortRecommendations(rules(profile, context)))
  if (!matched.length && isEmptyProfile(profile)) return conversationStarters(profile, context)
  const resolved = buildDiscovery(profile, context, matched)
  return [...resolved.categoryItems, ...resolved.discoveryItems]
}
