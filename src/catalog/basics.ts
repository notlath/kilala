import type { QuestionDefinition } from './types'

export const basics = [
  {
    id: 'basic.relationship',
    section: 'basics',
    type: 'single',
    custom: true,
    sourcePolicy: 'none',
    factor: null,
    title: 'basic.relationship.title',
    ask: 'basic.relationship.ask',
    options: [
      { id: 'dating', label: 'basic.relationship.dating' },
      { id: 'engaged', label: 'basic.relationship.engaged' },
      { id: 'married', label: 'basic.relationship.married' },
    ],
  },
  {
    id: 'basic.duration',
    section: 'basics',
    type: 'single',
    custom: true,
    sourcePolicy: 'none',
    factor: null,
    title: 'basic.duration.title',
    ask: 'basic.duration.ask',
    options: [
      { id: 'under6Months', label: 'basic.duration.under6Months' },
      { id: 'months6To12', label: 'basic.duration.months6To12' },
      { id: 'years1To3', label: 'basic.duration.years1To3' },
      { id: 'years3To10', label: 'basic.duration.years3To10' },
      { id: 'over10Years', label: 'basic.duration.over10Years' },
    ],
  },
  {
    id: 'basic.distance',
    section: 'basics',
    type: 'single',
    custom: true,
    sourcePolicy: 'none',
    factor: null,
    title: 'basic.distance.title',
    ask: 'basic.distance.ask',
    options: [
      { id: 'together', label: 'basic.distance.together' },
      { id: 'sameArea', label: 'basic.distance.sameArea' },
      { id: 'longDistance', label: 'basic.distance.longDistance' },
    ],
  },
  {
    id: 'basic.ageRange',
    section: 'basics',
    type: 'single',
    // Ranges only: an exact age is sensitive, so there is no free text.
    custom: false,
    sourcePolicy: 'none',
    factor: null,
    title: 'basic.ageRange.title',
    ask: 'basic.ageRange.ask',
    options: [
      { id: 'age18To24', label: 'basic.ageRange.age18To24' },
      { id: 'age25To34', label: 'basic.ageRange.age25To34' },
      { id: 'age35To44', label: 'basic.ageRange.age35To44' },
      { id: 'age45To54', label: 'basic.ageRange.age45To54' },
      { id: 'age55Plus', label: 'basic.ageRange.age55Plus' },
    ],
  },
] as const satisfies readonly QuestionDefinition[]
