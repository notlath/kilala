import type { CalendarDate } from './types'

// The local calendar day on or after today. In a normal year, 29 February falls on 28 February.
export function nextOccurrence({ month, day }: Pick<CalendarDate, 'month' | 'day'>, today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const occurrenceIn = (year: number) => {
    const lastDay = new Date(year, month, 0).getDate()
    return new Date(year, month - 1, Math.min(day, lastDay))
  }
  const current = occurrenceIn(start.getFullYear())
  return current < start ? occurrenceIn(start.getFullYear() + 1) : current
}
