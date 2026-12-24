import type { QuestionDefinition } from './types'

export const needs = [
  {
    id: 'need.underStress',
    section: 'needs',
    type: 'multi',
    sourcePolicy: 'confirmFirst',
    factor: 3,
    title: 'need.underStress.title',
    ask: 'need.underStress.ask',
    options: [
      { id: 'listen', label: 'need.underStress.listen' },
      { id: 'practicalHelp', label: 'need.underStress.practicalHelp' },
      { id: 'advice', label: 'need.underStress.advice' },
      { id: 'timeAlone', label: 'need.underStress.timeAlone' },
      { id: 'comfort', label: 'need.underStress.comfort' },
      { id: 'distraction', label: 'need.underStress.distraction' },
    ],
  },
] as const satisfies readonly QuestionDefinition[]
