import { expect, test } from 'vitest'
import { nextOccurrence } from './occasions'

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).getTime()

test.each([
  ['later the same day', { month: 1, day: 15 }, at(2026, 1, 15, 23), { year: 2026, month: 1, day: 15, daysAway: 0 }],
  ['yesterday waits a year', { month: 1, day: 14 }, at(2026, 1, 15), { year: 2027, month: 1, day: 14, daysAway: 364 }],
  ['across a year end', { month: 1, day: 5 }, at(2026, 12, 24, 1), { year: 2027, month: 1, day: 5, daysAway: 12 }],
  ['29 February in a leap year', { month: 2, day: 29 }, at(2028, 2, 1), { year: 2028, month: 2, day: 29, daysAway: 28 }],
  ['29 February in a normal year', { month: 2, day: 29 }, at(2027, 2, 1), { year: 2027, month: 2, day: 28, daysAway: 27 }],
  ['29 February the day after it was marked', { month: 2, day: 29 }, at(2027, 3, 1), { year: 2028, month: 2, day: 29, daysAway: 365 }],
])('%s', (_name, date, referenceDate, expected) => {
  expect(nextOccurrence(date, referenceDate)).toEqual(expected)
})
