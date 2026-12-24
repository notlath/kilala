import type { SectionDefinition } from './types'

// Orders follow the section sequence in QUESTIONNAIRE.md.
export const sections: readonly SectionDefinition[] = [
  { id: 'gifts', title: 'section.gifts', order: 6 },
  { id: 'needs', title: 'section.needs', order: 7 },
  { id: 'dates', title: 'section.dates', order: 9 },
]
