import type { QuestionDefinition } from './types'

export const needs = [
  {
    id: 'need.underStress',
    section: 'needs',
    type: 'multi',
    custom: true,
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
  {
    id: 'need.asksForSupport',
    section: 'needs',
    type: 'single',
    custom: true,
    sourcePolicy: 'act',
    factor: 3,
    title: 'need.asksForSupport.title',
    ask: 'need.asksForSupport.ask',
    options: [
      { id: 'direct', label: 'need.asksForSupport.direct' },
      { id: 'hints', label: 'need.asksForSupport.hints' },
      { id: 'quiet', label: 'need.asksForSupport.quiet' },
      { id: 'doesNotAsk', label: 'need.asksForSupport.doesNotAsk' },
    ],
  },
  {
    id: 'need.stressSigns',
    section: 'needs',
    type: 'list',
    sourcePolicy: 'act',
    factor: 4,
    title: 'need.stressSigns.title',
    ask: 'need.stressSigns.ask',
  },
] as const satisfies readonly QuestionDefinition[]
