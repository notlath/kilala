import type { CategoryRules } from './types'

export const starters = [
  { id: 'ask.starter.smile', title: 'starter.smile.title', prompt: 'starter.smile.prompt' },
  { id: 'ask.starter.freeDay', title: 'starter.freeDay.title', prompt: 'starter.freeDay.prompt' },
  { id: 'ask.starter.lookingForward', title: 'starter.lookingForward.title', prompt: 'starter.lookingForward.prompt' },
] as const

export const conversationStarters: CategoryRules = () => starters.map(starter => ({
  ...starter,
  category: 'discovery',
  kind: 'ask',
  because: [],
  warnings: [],
}))
