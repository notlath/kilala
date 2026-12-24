export { dateIdeas, giftIdeas } from './catalog'
export { insightsMessages } from './messages'
export type { InsightsMessageKey } from './messages'
export { supportDefault, supportReferral } from './support'
import { communication } from './communication'
import { conversationStarters } from './discovery'
import { sortRecommendations } from './policy'
import { support } from './support'
import type { CategoryRules } from './types'

export type { Reason, Recommendation, RecommendationCategory, SupportNotice } from './types'

const categories = [communication, support]

export const recommend: CategoryRules = (profile, context) => {
  const matched = categories.flatMap(rules => sortRecommendations(rules(profile, context)))
  return matched.length ? matched : conversationStarters(profile, context)
}
