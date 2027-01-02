import type { Locale } from '.'

export function formatDay(locale: Locale, timestamp: number) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(timestamp)
}

export function formatTime(locale: Locale, timestamp: number) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)
}

export function formatCalendarDate(locale: Locale, date: { month: number; day: number; year: number | null }) {
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    day: 'numeric',
    year: date.year === null ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(Date.UTC(date.year ?? 2000, date.month - 1, date.day))
}

// Today, tomorrow or a number of days, in the words of the language.
// Avoids ICU's formal capitalized "Samakalawa" for +2 days in Filipino.
export function formatDaysAway(locale: Locale, days: number) {
  return new Intl.RelativeTimeFormat(locale, { numeric: days >= 0 && days <= 1 ? 'auto' : 'always' }).format(days, 'day')
}

export function monthNames(locale: Locale) {
  const month = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' })
  return Array.from({ length: 12 }, (_, index) => month.format(Date.UTC(2000, index)))
}
