import { questions, sections, type QuestionId } from '.'
import { nextOccurrence } from './occasions'
import type { CalendarDate } from './types'
import { isUnsure, needsAsking, type AnswerContent } from './validate'

type DashboardProfile = {
  answers: Partial<Record<QuestionId, Pick<AnswerContent, 'value' | 'source'>>>
  flags: readonly QuestionId[]
  // Where the guest left an unfinished section.
  resume: QuestionId | null
}

// Every question in a section applies: none depends on another answer. Ask-list questions have no section.
const applicable = questions.filter(({ section }) => sections.some(({ id }) => id === section))

export function dashboard(profile: DashboardProfile, today: Date) {
  const { answers } = profile
  const answered = applicable.filter(({ id }) => answers[id])
  const given = answered.flatMap(({ id }) => answers[id] ?? [])
  // "Not sure" is an answer, so it is never asked again, but it is evidence of nothing.
  const known = given.filter(({ value }) => !isUnsure(value))
  return {
    next: nextQuestion(profile),
    dates: upcomingDates(profile, today),
    answered: answered.length,
    total: applicable.length,
    evidence: {
      confirmed: known.filter(({ source }) => source === 'confirmed').length,
      observed: known.filter(({ source }) => source === 'observed').length,
      guess: known.filter(({ source }) => source === 'guess').length,
      facts: known.filter(({ source }) => source === null).length,
      unsure: given.length - known.length,
    },
    sections: sections.map(({ id, title }) => {
      const steps = applicable.filter(({ section }) => section === id)
      return {
        id,
        title,
        answered: steps.filter(question => answers[question.id]),
        next: steps.find(question => !answers[question.id]),
        total: steps.length,
      }
    }),
  }
}

export type Dashboard = ReturnType<typeof dashboard>

function nextQuestion({ answers, flags, resume }: DashboardProfile) {
  const unanswered = applicable.filter(({ id }) => !answers[id])
  const unconfirmed = applicable.filter(question => needsAsking(question, answers[question.id]?.source ?? null))

  const place = applicable.findIndex(({ id }) => id === resume)
  const left = unanswered.filter(({ section }) => section === applicable[place]?.section)
  const resumed = left.find(question => applicable.indexOf(question) >= place) ?? left[0]
  if (resumed) return { question: resumed, reason: 'resume' as const }

  const flagged = applicable.find(question => flags.includes(question.id)
    && (unanswered.includes(question) || unconfirmed.includes(question)))
  if (flagged) return { question: flagged, reason: 'flagged' as const }

  if (unanswered.length) return {
    question: unanswered[0],
    reason: unanswered.length === applicable.length ? 'start' as const : 'next' as const,
  }
  return unconfirmed.length ? { question: unconfirmed[0], reason: 'confirm' as const } : null
}

export function upcomingDates({ answers }: Pick<DashboardProfile, 'answers'>, today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const upcoming = (questionId: QuestionId, label: string | null, date: CalendarDate) => {
    const on = nextOccurrence(date, today)
    // Rounded, because a day can last 23 or 25 hours.
    return { questionId, label, on, days: Math.round((on.getTime() - start.getTime()) / 86_400_000) }
  }
  return applicable.flatMap(({ id }) => {
    const value = answers[id]?.value
    if (value?.type === 'date') return [upcoming(id, null, value)]
    if (value?.type === 'dates') return value.entries.map(entry => upcoming(id, entry.label, entry))
    return []
  }).sort((left, right) => left.days - right.days)
}
