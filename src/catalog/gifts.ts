import type { QuestionDefinition } from './types'

export const gifts = [
  {
    id: 'gift.wishes',
    section: 'gifts',
    type: 'list',
    sourcePolicy: 'confirmedOnly',
    sources: ['confirmed'],
    factor: 2,
    title: 'gift.wishes.title',
    ask: 'gift.wishes.ask',
  },
] as const satisfies readonly QuestionDefinition[]
