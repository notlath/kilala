import type { Locale } from '.'

export function formatDay(locale: Locale, timestamp: number) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(timestamp)
}

export function formatCalendarDate(locale: Locale, date: { month: number; day: number; year: number | null }) {
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    day: 'numeric',
    year: date.year === null ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(Date.UTC(date.year ?? 2000, date.month - 1, date.day))
}

export function monthNames(locale: Locale) {
  const month = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
  return Array.from({ length: 12 }, (_, index) => month.format(Date.UTC(2000, index)))
}
