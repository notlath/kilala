export type Occurrence = { year: number; month: number; day: number; daysAway: number }

// The next yearly return of a date, counted in local calendar days. In a normal year 29 February falls on the 28th.
export function nextOccurrence(date: { month: number; day: number }, referenceDate: number): Occurrence {
  const now = new Date(referenceDate)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const inYear = (year: number) => {
    const day = Math.min(date.day, new Date(Date.UTC(year, date.month, 0)).getUTCDate())
    // UTC days are all 24 hours long, so a clock change cannot shift the count.
    return { year, month: date.month, day, daysAway: (Date.UTC(year, date.month - 1, day) - today) / 86_400_000 }
  }
  const thisYear = inYear(now.getFullYear())
  return thisYear.daysAway < 0 ? inYear(now.getFullYear() + 1) : thisYear
}
