import { findQuestion, questions, sections, type AnswerValue, type Question, type QuestionId, type Source } from '../catalog'
import { isUnsure, needsAsking, takesSource } from '../catalog/validate'
import type { InsightsMessageKey } from './messages'
import { allowedQuestions, evaluatePolicy, isStale, readAnswer, type AllowedQuestionId } from './policy'
import type { CategoryRules, Recommendation, RecommendationContext, RecommendationProfile } from './types'

export const starters = [
  { id: 'ask.starter.smile', title: 'starter.smile.title', prompt: 'starter.smile.prompt' },
  { id: 'ask.starter.freeDay', title: 'starter.freeDay.title', prompt: 'starter.freeDay.prompt' },
  { id: 'ask.starter.lookingForward', title: 'starter.lookingForward.title', prompt: 'starter.lookingForward.prompt' },
] as const

export const conversationStarters: CategoryRules = () => starters.map(starter => ({
  ...starter,
  category: 'discovery',
  kind: 'ask',
  because: [],
  warnings: [],
}))

const sectionOrder = new Map(sections.map(section => [section.id, section.order]))
const questionnaireIndex = new Map(
  [...questions]
    .sort((left, right) => (sectionOrder.get(left.section) ?? 99) - (sectionOrder.get(right.section) ?? 99))
    .map((question, index) => [question.id, index]),
)

// Ordered once by factor rank then questionnaire order so every discovery group shares the same tie-break.
const askableQuestions: readonly { id: AllowedQuestionId; question: Question }[] = allowedQuestions
  .map(id => ({ id, question: findQuestion(id) }))
  .filter(({ question }) => takesSource(question, 'partner'))
  .sort((left, right) => {
    const factorDelta = (left.question.factor ?? 99) - (right.question.factor ?? 99)
    if (factorDelta !== 0) return factorDelta
    return (questionnaireIndex.get(left.id) ?? 999) - (questionnaireIndex.get(right.id) ?? 999)
  })

export function isEmptyProfile(profile: RecommendationProfile) {
  if (askableQuestions.some(({ id }) => profile.flags.includes(id))) return false
  return !askableQuestions.some(({ id }) => {
    const answer = readAnswer(profile, id)
    return answer !== undefined && isUsableValue(answer.value)
  })
}

export function buildDiscovery(
  profile: RecommendationProfile,
  context: RecommendationContext,
  categoryItems: readonly Recommendation[],
) {
  const referenceDate = context.referenceDate
  const seen = new Set<QuestionId>()
  const flaggedIds = new Set<QuestionId>()
  const discoveryItems: Recommendation[] = []

  for (const { id, question } of askableQuestions) {
    if (!profile.flags.includes(id)) continue
    const answer = readAnswer(profile, id)
    if (answer && !needsAsking(question, answer.source)) continue
    seen.add(id)
    flaggedIds.add(id)
    if (!answer) {
      discoveryItems.push({
        id: `ask.flagged.${id}`,
        category: 'discovery',
        kind: 'ask',
        questionId: id,
        title: question.title,
        prompt: question.ask,
        because: [],
        warnings: ['discovery.flagged.note'],
      })
      continue
    }
    const decision = evaluatePolicy([answer], referenceDate)
    discoveryItems.push({
      id: `ask.flagged.${id}`,
      category: 'discovery',
      kind: 'ask',
      questionId: id,
      title: question.title,
      prompt: question.ask,
      because: decision.because,
      warnings: withConfirmedOnlyWarning(question, answer.source, ['discovery.flagged.note', ...decision.warnings]),
    })
  }

  // An explicit ask-list flag wins over a category confirmFirst ask; otherwise the category ask wins over ask.guess.
  const keptCategory = categoryItems.filter(item => !askedQuestionIds(item).some(id => flaggedIds.has(id)))
  const coveredByCategoryAsk = new Set(keptCategory.flatMap(askedQuestionIds))

  for (const { id, question } of askableQuestions) {
    if (seen.has(id)) continue
    if (coveredByCategoryAsk.has(id)) {
      seen.add(id)
      continue
    }
    const answer = readAnswer(profile, id)
    if (!answer || !needsAsking(question, answer.source)) continue
    seen.add(id)
    const decision = evaluatePolicy([answer], referenceDate)
    discoveryItems.push({
      id: `ask.guess.${id}`,
      category: 'discovery',
      kind: 'ask',
      questionId: id,
      title: question.title,
      prompt: question.ask,
      because: decision.because,
      warnings: withConfirmedOnlyWarning(question, answer.source, decision.warnings),
    })
  }

  for (const { id, question } of askableQuestions) {
    if (seen.has(id)) continue
    const answer = readAnswer(profile, id)
    if (!answer || !isStale(answer.updatedAt, referenceDate)) continue
    seen.add(id)
    const decision = evaluatePolicy([answer], referenceDate)
    discoveryItems.push({
      id: `ask.stale.${id}`,
      category: 'discovery',
      kind: 'ask',
      questionId: id,
      title: 'discovery.stale.title',
      prompt: question.ask,
      because: decision.because,
      warnings: decision.warnings,
    })
  }

  for (const { id, question } of askableQuestions) {
    if (seen.has(id)) continue
    if (question.factor === null || question.factor < 2 || question.factor > 8) continue
    if (readAnswer(profile, id)) continue
    seen.add(id)
    discoveryItems.push({
      id: `ask.gaps.${id}`,
      category: 'discovery',
      kind: 'ask',
      questionId: id,
      title: question.title,
      prompt: question.ask,
      because: [],
      warnings: [],
    })
  }

  return { categoryItems: keptCategory, discoveryItems }
}

function isUsableValue(value: AnswerValue) {
  if (isUnsure(value)) return false
  if (value.type === 'single') return value.option !== null && value.option !== 'noPreference'
  if (value.type === 'multi') return value.options.some(option => option !== 'nothingUnusual')
  if (value.type === 'list') return value.entries.length > 0
  if (value.type === 'text') return value.text.trim().length > 0
  return false
}

function askedQuestionIds(item: Recommendation): QuestionId[] {
  if (item.kind !== 'ask') return []
  return item.because
    .map(reason => reason.questionId)
    .filter(id => findQuestion(id).ask === item.prompt)
}

function withConfirmedOnlyWarning(
  question: Question,
  source: Source | null,
  warnings: readonly InsightsMessageKey[],
): InsightsMessageKey[] {
  if (question.sourcePolicy === 'confirmedOnly' && needsAsking(question, source)) {
    return [...warnings, 'discovery.warning.confirmedOnly']
  }
  return [...warnings]
}
