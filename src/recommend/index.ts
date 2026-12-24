export { dateIdeas, giftIdeas } from './catalog'
export { insightsMessages } from './messages'
export type { InsightsMessageKey } from './messages'
import { conversationStarters } from './discovery'
import { support } from './support'
import type { CategoryRules } from './types'

export type { Recommendation } from './types'

const categories = [support]

export const recommend: CategoryRules = (profile, context) => {
  const matched = categories.flatMap(rules => rules(profile, context))
  return matched.length ? matched : conversationStarters(profile, context)
}
