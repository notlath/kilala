export { dateIdeas, giftIdeas } from './catalog'
export { categoryQuestions } from './discovery'
export { emptyPlan, giftOccasion, uninterpreted } from './ideas'
export type { Blocker, Occasion } from './ideas'
export { insightsMessages } from './messages'
export type { InsightsMessageKey } from './messages'
export { supportDefault, supportReferral } from './support'
import { activities } from './activities'
import { communication } from './communication'
import { addQuestions, conversationStarters, isEmptyProfile, ruleCategories } from './discovery'
import { giftOccasion, planDates, planGifts } from './ideas'
import { showEachRuleFirst, sortRecommendations } from './policy'
import { support } from './support'
import type { CategoryRules, RecommendationCategory, RecommendationProfile } from './types'

export type { Reason, Recommendation, RecommendationCategory, SupportNotice } from './types'

const categories = ['communication', 'support', 'activities', 'dates', 'gifts', 'discovery'] as const

// An occasion within 30 days puts gifts first. Nothing else changes the order.
export function categoryOrder(profile: RecommendationProfile, referenceDate: number): readonly RecommendationCategory[] {
  return giftOccasion(profile, referenceDate) ? ['gifts', ...categories.filter(category => category !== 'gifts')] : categories
}

export const recommend: CategoryRules = (profile, context) => {
  const dates = planDates(profile, context)
  const gifts = planGifts(profile, context)
  const matched = [
    ...[communication, support, activities].flatMap(rules => showEachRuleFirst(sortRecommendations(rules(profile, context)))),
    ...dates.items,
    ...gifts.items,
  ]
  if (!matched.length && isEmptyProfile(profile)) return conversationStarters(profile, context)
  // A category whose ideas were all removed explains that instead of asking questions.
  const settled = [
    ...matched.map(item => item.category),
    ...(dates.blockers.length ? ['dates'] : []),
    ...(gifts.blockers.length ? ['gifts'] : []),
  ]
  const items = addQuestions(
    profile,
    context,
    // A guess that dates and gifts both rest on is asked once.
    matched.filter(item => item.category !== 'gifts' || item.kind === 'action'
      || !dates.items.some(date => date.kind === 'ask' && date.prompt === item.prompt)),
    ruleCategories.filter(category => !settled.includes(category)),
  )
  return categoryOrder(profile, context.referenceDate).flatMap(category => items.filter(item => item.category === category))
}
