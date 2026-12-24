import { expect, test } from 'vitest'
import { nextOccurrence } from './occasions'

const day = (year: number, month: number, date: number, hour = 0) => new Date(year, month - 1, date, hour)

test.each([
  ['later this year', { month: 12, day: 25 }, day(2026, 12, 24), day(2026, 12, 25)],
  ['today, early in the morning', { month: 12, day: 24 }, day(2026, 12, 24), day(2026, 12, 24)],
  ['today, just before midnight', { month: 12, day: 24 }, day(2026, 12, 24, 23), day(2026, 12, 24)],
  ['yesterday moves to next year', { month: 12, day: 23 }, day(2026, 12, 24), day(2027, 12, 23)],
  ['across a year end', { month: 1, day: 1 }, day(2026, 12, 31, 23), day(2027, 1, 1)],
  ['29 February in a normal year', { month: 2, day: 29 }, day(2027, 1, 10), day(2027, 2, 28)],
  ['29 February on 28 February of a normal year', { month: 2, day: 29 }, day(2027, 2, 28, 12), day(2027, 2, 28)],
  ['29 February after it passed in a normal year', { month: 2, day: 29 }, day(2027, 3, 1), day(2028, 2, 29)],
  ['29 February on 28 February of a leap year', { month: 2, day: 29 }, day(2028, 2, 28), day(2028, 2, 29)],
  ['29 February on the day itself', { month: 2, day: 29 }, day(2028, 2, 29, 23), day(2028, 2, 29)],
])('finds the next occurrence: %s', (_, date, today, expected) => {
  expect(nextOccurrence(date, today)).toEqual(expected)
})
