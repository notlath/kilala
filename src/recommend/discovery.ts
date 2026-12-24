import type { CategoryRules } from './types'

const starters = [
  { id: 'ask.starter.smile', title: 'starter.smile.title', prompt: 'starter.smile.prompt' },
  { id: 'ask.starter.freeDay', title: 'starter.freeDay.title', prompt: 'starter.freeDay.prompt' },
  { id: 'ask.starter.lookingForward', title: 'starter.lookingForward.title', prompt: 'starter.lookingForward.prompt' },
] as const

export const discovery: CategoryRules = profile => {
  if (Object.keys(profile.answers).length) return []
  return starters.map(starter => ({
    ...starter,
    category: 'discovery',
    kind: 'ask',
    because: [],
    warnings: [],
  }))
}
