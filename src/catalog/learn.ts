import type { QuestionDefinition } from './types'

// The guest's own questions for the partner. They live on the ask-list, not in `sections`, and are not partner answers.
export const learn = [
  {
    id: 'learn.questions',
    section: 'learn',
    type: 'list',
    sourcePolicy: 'none',
    factor: null,
    title: 'learn.questions.title',
    ask: 'learn.questions.title',
  },
] as const satisfies readonly QuestionDefinition[]
