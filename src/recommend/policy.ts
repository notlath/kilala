import { findQuestion, type QuestionId, type Source } from '../catalog'
import type { SourcePolicy } from '../catalog/types'
import type { MessageKey } from '../i18n'
import type { Answer } from '../store/records'
import type { InsightsMessageKey } from './messages'
import type { Reason, Recommendation, RecommendationProfile } from './types'

// Explicit allow-list of question IDs rules may read; excludes demographics, dates and astrology.
export const allowedQuestions = [
  'basic.distance',
  'comm.social', 'comm.plans', 'comm.directness', 'comm.preferredChannel', 'comm.topics', 'comm.uncomfortable', 'comm.goodNews',
  'food.favorites', 'food.cuisines', 'food.restaurants', 'food.dislikes', 'food.restrictions', 'food.dining',
  'ent.movies', 'ent.genres', 'ent.music', 'ent.books', 'ent.games',
  'life.hobbies', 'life.weekend', 'life.social', 'life.travel', 'life.places', 'life.wantToTry',
  'gift.wishes', 'gift.types', 'gift.flowers', 'gift.colors', 'gift.surprises',
  'need.underStress', 'need.asksForSupport', 'need.stressSigns', 'need.currentLoad', 'need.appreciated', 'need.caring', 'need.thanksFor',
  'habit.showsAffection', 'habit.disagreement', 'habit.myPart', 'habit.afterConflict', 'habit.talkTiming', 'habit.qualityTime',
  'habit.boundaries', 'habit.expectations',
] as const satisfies readonly QuestionId[]

export type AllowedQuestionId = (typeof allowedQuestions)[number]
export const allowedQuestionIds: ReadonlySet<QuestionId> = new Set(allowedQuestions)

const sourceRank: Record<Source, number> = { confirmed: 0, observed: 1, guess: 2 }
const policyRank: Record<SourcePolicy, number> = { none: 0, act: 1, confirmFirst: 2, confirmedOnly: 3 }

export function readAnswer(profile: RecommendationProfile, id: AllowedQuestionId): Answer | undefined {
  return profile.answers[id]
}

export function isStale(updatedAt: number, referenceDate: number) {
  const saved = new Date(updatedAt)
  const year = saved.getUTCFullYear() + 1
  const month = saved.getUTCMonth()
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cutoff = Date.UTC(
    year,
    month,
    Math.min(saved.getUTCDate(), lastDay),
    saved.getUTCHours(),
    saved.getUTCMinutes(),
    saved.getUTCSeconds(),
    saved.getUTCMilliseconds(),
  )
  return referenceDate > cutoff
}

export type PolicyResult = {
  kind: 'action' | 'ask'
  source: Source | null
  because: Reason[]
  warnings: InsightsMessageKey[]
  ask: MessageKey
}

export function evaluatePolicy(
  answers: readonly Answer[],
  referenceDate: number,
  minPolicy?: SourcePolicy,
): PolicyResult {
  const weakest = answers.reduce((current, candidate) =>
    rankOfSource(candidate.source) > rankOfSource(current.source) ? candidate : current)
  const strictest = answers.reduce<SourcePolicy>((current, candidate) => {
    const candidatePolicy = findQuestion(candidate.questionId).sourcePolicy
    return policyRank[candidatePolicy] > policyRank[current] ? candidatePolicy : current
  }, minPolicy ?? 'none')

  const warnings: InsightsMessageKey[] = weakest.source === 'guess'
    ? ['recommendation.warning.guess']
    : weakest.source === 'observed'
      ? ['recommendation.warning.observed']
      : []

  const needsAsk = (strictest === 'confirmedOnly' && weakest.source !== 'confirmed' && weakest.source !== null)
    || (strictest === 'confirmFirst' && weakest.source === 'guess')

  const because: Reason[] = answers.map(answer => ({
    questionId: answer.questionId,
    value: answer.value,
    source: answer.source,
    ...(isStale(answer.updatedAt, referenceDate) ? { stale: true } : {}),
  }))

  return {
    kind: needsAsk ? 'ask' : 'action',
    source: weakest.source,
    because,
    warnings,
    ask: findQuestion(weakest.questionId).ask,
  }
}

export function sortRecommendations(items: readonly Recommendation[]): Recommendation[] {
  return [...items].sort((left, right) => {
    const sourceDelta = rankOfReasons(left.because) - rankOfReasons(right.because)
    if (sourceDelta !== 0) return sourceDelta
    return factorOfReasons(left.because) - factorOfReasons(right.because)
  })
}

// Inside one source level, the first card of each rule comes before a second card of any rule.
// An ID starts with its category and rule, as in support.matched.listen.
export function showEachRuleFirst(sorted: readonly Recommendation[]): Recommendation[] {
  const groupOf = ({ id, because }: Recommendation) => [rankOfReasons(because), ...id.split('.').slice(0, 2)].join('.')
  const groups = sorted.map(groupOf)
  const first = new Set(sorted.filter((item, index) => groups.indexOf(groupOf(item)) === index))
  return [...sorted].sort((left, right) =>
    rankOfReasons(left.because) - rankOfReasons(right.because) || Number(first.has(right)) - Number(first.has(left)))
}

function rankOfSource(source: Source | null) {
  return source === null ? 0 : sourceRank[source]
}

function rankOfReasons(reasons: readonly Reason[]) {
  return reasons.reduce((max, reason) => Math.max(max, rankOfSource(reason.source)), 0)
}

function factorOfReasons(reasons: readonly Reason[]) {
  return reasons.reduce((min, reason) => {
    const factor = findQuestion(reason.questionId).factor
    return factor === null ? min : Math.min(min, factor)
  }, 99)
}
