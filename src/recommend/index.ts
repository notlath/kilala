export { dateIdeas, giftIdeas } from './catalog'
export { emptyPlan, giftOccasion, uninterpreted, unknownGift } from './ideas'
export type { Blocker, Occasion } from './ideas'
export { insightsMessages } from './messages'
export type { InsightsMessageKey } from './messages'
export { supportDefault, supportReferral } from './support'
import { communication } from './communication'
import { conversationStarters } from './discovery'
import { giftOccasion, planDates, planGifts } from './ideas'
import { sortRecommendations } from './policy'
import { support } from './support'
import type { CategoryRules } from './types'

export type { Reason, Recommendation, RecommendationCategory, SupportNotice } from './types'

const categories = [communication, support]

export const recommend: CategoryRules = (profile, context) => {
  const tips = categories.flatMap(rules => sortRecommendations(rules(profile, context)))
  const dates = planDates(profile, context).items
  // A guess that both categories rest on is asked once.
  const gifts = planGifts(profile, context).items
    .filter(item => item.kind === 'action' || !dates.some(date => date.kind === 'ask' && date.prompt === item.prompt))
  const matched = giftOccasion(profile, context.referenceDate) ? [...gifts, ...tips, ...dates] : [...tips, ...dates, ...gifts]
  return matched.length ? matched : conversationStarters(profile, context)
}
