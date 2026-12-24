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
  {
    id: 'date.anniversary',
    section: 'dates',
    type: 'date',
    sourcePolicy: 'none',
    factor: null,
    title: 'date.anniversary.title',
    ask: 'date.anniversary.ask',
  },
  {
    id: 'date.other',
    section: 'dates',
    type: 'dates',
    sourcePolicy: 'none',
    factor: null,
    title: 'date.other.title',
    ask: 'date.other.ask',
  },
  {
    id: 'date.celebrations',
    section: 'dates',
    type: 'multi',
    custom: true,
    sourcePolicy: 'confirmFirst',
    factor: null,
    title: 'date.celebrations.title',
    ask: 'date.celebrations.ask',
    options: [
      { id: 'birthday', label: 'date.celebrations.birthday' },
      { id: 'anniversary', label: 'date.celebrations.anniversary' },
      { id: 'christmas', label: 'date.celebrations.christmas' },
      { id: 'valentines', label: 'date.celebrations.valentines' },
      { id: 'monthsary', label: 'date.celebrations.monthsary' },
      { id: 'family', label: 'date.celebrations.family' },
    ],
  },
] as const satisfies readonly QuestionDefinition[]
