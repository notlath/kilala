import type { QuestionDefinition } from './types'

export const dates = [
  {
    id: 'date.birthday',
    section: 'dates',
    type: 'date',
    sourcePolicy: 'none',
    factor: null,
    title: 'date.birthday.title',
    ask: 'date.birthday.ask',
  },
] as const satisfies readonly QuestionDefinition[]
