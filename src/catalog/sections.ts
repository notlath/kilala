import type { SectionDefinition } from './types'

// Orders follow the section sequence in QUESTIONNAIRE.md.
export const sections: readonly SectionDefinition[] = [
  { id: 'food', title: 'section.food', order: 3 },
  { id: 'entertainment', title: 'section.entertainment', order: 4 },
  { id: 'lifestyle', title: 'section.lifestyle', order: 5 },
  { id: 'gifts', title: 'section.gifts', order: 6 },
  { id: 'needs', title: 'section.needs', order: 7 },
  { id: 'dates', title: 'section.dates', order: 9 },
]
