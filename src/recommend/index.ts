export { dateIdeas, giftIdeas } from './catalog'
export { emptyPlan, giftOccasion, planGifts, uninterpreted, unknownGift } from './ideas'
export type { Blocker, Occasion } from './ideas'
export { insightsMessages } from './messages'
export type { InsightsMessageKey } from './messages'
export { supportDefault, supportReferral } from './support'
import { activities } from './activities'
import { communication } from './communication'
import { buildDiscovery, conversationStarters, isEmptyProfile } from './discovery'
import { giftOccasion, planDates, planGifts } from './ideas'
import { sortRecommendations } from './policy'
import { support } from './support'
import type { CategoryRules } from './types'

export type { Reason, Recommendation, RecommendationCategory, SupportNotice } from './types'

const categories = [communication, support, activities]

export const recommend: CategoryRules = (profile, context) => {
  const tips = categories.flatMap(rules => sortRecommendations(rules(profile, context)))
  const dates = planDates(profile, context).items
  // A guess that both categories rest on is asked once.
  const gifts = planGifts(profile, context).items
    .filter(item => item.kind === 'action' || !dates.some(date => date.kind === 'ask' && date.prompt === item.prompt))
  const matched = giftOccasion(profile, context.referenceDate) ? [...gifts, ...tips, ...dates] : [...tips, ...dates, ...gifts]
  if (!matched.length && isEmptyProfile(profile)) return conversationStarters(profile, context)
  const resolved = buildDiscovery(profile, context, matched)
  return [...resolved.categoryItems, ...resolved.discoveryItems]
}
