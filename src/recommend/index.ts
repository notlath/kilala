import { discovery } from './discovery'
import { support } from './support'
import type { CategoryRules } from './types'

export type { Recommendation } from './types'

const categories = [support, discovery]

export const recommend: CategoryRules = (profile, context) =>
  categories.flatMap(rules => rules(profile, context))
