import type { AnswerValue, QuestionId, Source } from '../catalog'
import { parts } from '../catalog/compare'
import { nextOccurrence, type Occurrence } from '../catalog/occasions'
import type { Answer } from '../store/records'
import { budgetBands, dateIdeas, giftIdeas, timeBands, type DateIdea, type GiftIdea } from './catalog'
import { evaluatePolicy, readAnswer, sortRecommendations, type AllowedQuestionId } from './policy'
import type { InsightsMessageKey } from './messages'
import type { Recommendation, RecommendationContext, RecommendationProfile } from './types'

const interests = [
  'food.favorites', 'food.cuisines', 'food.restaurants', 'food.dining',
  'ent.movies', 'ent.genres', 'ent.music', 'ent.books', 'ent.games',
  'life.hobbies', 'life.weekend', 'life.social', 'life.travel', 'life.places', 'life.wantToTry',
] as const satisfies readonly AllowedQuestionId[]
const limits = ['food.dislikes', 'food.restrictions', 'comm.uncomfortable', 'habit.boundaries'] as const satisfies readonly AllowedQuestionId[]
const points: Record<Source, number> = { confirmed: 3, observed: 2, guess: 1 }

// What removed an idea: a filter of the guest, or the answer to this question.
export type Blocker = 'budget' | 'time' | AllowedQuestionId
// blockers is filled only when ideas matched and every one of them was removed.
export type IdeaPlan = { items: Recommendation[]; blockers: Blocker[] }

type Idea = DateIdea | GiftIdea
type Candidate = { idea: Idea; matched: Answer[] }

export function planDates(profile: RecommendationProfile, context: RecommendationContext): IdeaPlan {
  const { referenceDate } = context
  const { open, blockers } = filterIdeas(profile, context, dateIdeas.map(idea => ({ idea, matched: matchedAnswers(profile, idea) })))

  const wanted = readAnswer(profile, 'life.wantToTry')
  // Nobody can tell whether the partner's own words describe something that works remotely.
  const apart = chose(profile, 'basic.distance', 'longDistance').map((): Blocker => 'basic.distance')
  const novel = writtenIdeas(profile, wanted, []).map(entry => ({ ...entry, blockers: [...apart, ...entry.blockers] }))
  const openNovel = novel.filter(entry => !entry.blockers.length)

  const load = readAnswer(profile, 'need.currentLoad')
  const demanding = load?.value.type === 'multi' && load.value.options.some(option => option !== 'nothingUnusual') ? [load] : []
  const planned = [...chose(profile, 'comm.plans', 'planned'), ...chose(profile, 'gift.surprises', 'knowPlan')]
  const easy = (item: Recommendation) =>
    demanding.length > 0 && dateIdeas.some(idea => idea.id === item.id && idea.effort === 'low')

  const sorted = sortRecommendations([
    ...ideaActions('dates', profile, open, referenceDate),
    ...writtenActions('dates', 'date.novel', wanted, openNovel, referenceDate, { title: 'plan.novel.title', body: 'plan.novel.body' }),
  ])
  // Added after sorting, so the source of a reminder never changes the rank of an idea.
  const actions = [...sorted.filter(easy), ...sorted.filter(item => !easy(item))]
    .map(item => addNote(item, planned, 'plan.tellPlan', referenceDate))
    .map(item => addNote(item, easy(item) ? demanding : [], 'plan.lowEnergy', referenceDate))
  const asks = questionsFor('dates', [...open.flatMap(({ matched }) => matched), ...(wanted && openNovel.length ? [wanted] : [])], referenceDate)
  return finish([...actions, ...asks], [...blockers, ...novel.flatMap(entry => entry.blockers)])
}

export function planGifts(profile: RecommendationProfile, context: RecommendationContext): IdeaPlan {
  const { referenceDate } = context
  const declined = chose(profile, 'gift.types', 'noGifts')
  if (declined.length) {
    const { kind, because, warnings } = evaluatePolicy(declined, referenceDate)
    return finish(kind === 'ask' ? questionsFor('gifts', declined, referenceDate) : [{
      id: 'gift.noGifts', category: 'gifts', kind, title: 'plan.noGifts.title', body: 'plan.noGifts.body', because, warnings,
    }], [])
  }

  const types = readAnswer(profile, 'gift.types')
  const { open, blockers } = filterIdeas(profile, context, giftIdeas.map(idea => {
    const interest = matchedAnswers(profile, idea)
    return { idea, matched: types && matches(types, idea) && interest.length ? [types, ...interest] : [] }
  }))
  const wishes = readAnswer(profile, 'gift.wishes')
  const wished = writtenIdeas(profile, wishes, [])
  const openWishes = wished.filter(entry => !entry.blockers.length)
  const flowers = readAnswer(profile, 'gift.flowers')
  const named = writtenIdeas(profile, flowers, ['flowers'])
  const openFlowers = named.filter(entry => !entry.blockers.length)

  // A confirmed wish has the strongest source and factor rank, so sorting keeps it first.
  const actions = sortRecommendations([
    ...writtenActions('gifts', 'gift.wish', wishes, openWishes, referenceDate, { title: 'plan.wish.title', body: 'plan.wish.body' }),
    ...ideaActions('gifts', profile, open, referenceDate),
    ...writtenActions('gifts', 'gift.flowers', flowers, openFlowers, referenceDate, { title: 'plan.flowers.title', body: 'plan.flowers.body' }),
  ])
  const asks = questionsFor('gifts', [
    ...(wishes && openWishes.length ? [wishes] : []),
    ...open.flatMap(({ matched }) => matched),
    ...(flowers && openFlowers.length ? [flowers] : []),
  ], referenceDate)
  return finish([...actions, ...asks], [...blockers, ...[...wished, ...named].flatMap(entry => entry.blockers)])
}

// Which filters and answers left a category empty although ideas matched.
export function emptyPlan(profile: RecommendationProfile, context: RecommendationContext) {
  return { dates: planDates(profile, context).blockers, gifts: planGifts(profile, context).blockers }
}

export function unknownGift({ answers }: RecommendationProfile) {
  const known = ['gift.wishes', 'gift.types', 'gift.flowers', 'gift.colors', 'gift.surprises'] as const
  return known.some(id => answers[id])
    ? null
    : { id: 'gift.unknown', title: 'plan.unknown.title', prompt: 'plan.unknown.prompt' } as const
}

const occasions = ['date.birthday', 'date.anniversary', 'date.other'] as const satisfies readonly QuestionId[]
export type Occasion = Occurrence & { questionId: (typeof occasions)[number]; label: string | null }

// The only reader of dates here. An occasion orders and names; it says nothing about taste.
export function giftOccasion(profile: RecommendationProfile, referenceDate: number): Occasion | null {
  if (chose(profile, 'gift.types', 'noGifts').length) return null
  const [nearest] = occasions
    .flatMap(questionId => datesIn(profile.answers[questionId]?.value)
      .map((date): Occasion => ({ questionId, label: date.label, ...nextOccurrence(date, referenceDate) })))
    .filter(({ daysAway }) => daysAway <= 30)
    .sort((left, right) => left.daysAway - right.daysAway)
  return nearest ?? null
}

function datesIn(value: AnswerValue | undefined) {
  if (value?.type === 'date') return [{ label: null, month: value.month, day: value.day }]
  return value?.type === 'dates' ? value.entries : []
}

// Typed entries that equal no catalog tag. Words used as they are, such as a wish, need no match.
export function uninterpreted(profile: RecommendationProfile): { questionId: QuestionId; entries: string[] }[] {
  const ideas: readonly Idea[] = [...dateIdeas, ...giftIdeas]
  const terms = ideas.flatMap(termsOf)
  const tags = ideas.flatMap(idea => idea.tags.flatMap((tag): string[] => 'tag' in tag ? [tag.tag] : []))
  const unknown = (questionId: AllowedQuestionId, known: string[]) => {
    const answer = readAnswer(profile, questionId)
    const entries = answer ? parts(answer.value).written.filter(entry => !known.includes(entry.toLowerCase())) : []
    return entries.length ? [{ questionId, entries }] : []
  }
  return [
    ...limits.flatMap(id => unknown(id, terms)),
    ...[...interests, 'gift.types' as const].filter(id => id !== 'life.wantToTry').flatMap(id => unknown(id, tags)),
  ]
}

function finish(items: Recommendation[], blockers: Blocker[]): IdeaPlan {
  return { items, blockers: items.length ? [] : [...new Set(blockers)] }
}

// Filters and exclusions run before any score, so a score cannot bring an idea back.
function filterIdeas(profile: RecommendationProfile, context: RecommendationContext, candidates: Candidate[]) {
  const checked = candidates.filter(({ matched }) => matched.length)
    .map(candidate => ({ ...candidate, blockers: blockersOf(candidate.idea, profile, context) }))
  const score = ({ matched }: Candidate) => matched.reduce((sum, { source }) => sum + (source ? points[source] : 0), 0)
  return {
    open: checked.filter(({ blockers }) => !blockers.length).sort((left, right) => score(right) - score(left)),
    blockers: checked.flatMap(({ blockers }) => blockers),
  }
}

function blockersOf(idea: Idea, profile: RecommendationProfile, { budget, time }: RecommendationContext): Blocker[] {
  const tooCostly = budget && budgetBands.indexOf(idea.budget) > budgetBands.indexOf(budget)
  const tooLong = time && 'time' in idea && timeBands.indexOf(idea.time) > timeBands.indexOf(time)
  const inPerson = 'setting' in idea && idea.setting !== 'remote'
  return [
    ...(tooCostly ? ['budget' as const] : []),
    ...(tooLong ? ['time' as const] : []),
    ...(inPerson ? chose(profile, 'basic.distance', 'longDistance').map(() => 'basic.distance' as const) : []),
    ...excludedBy(profile, termsOf(idea)),
  ]
}

// Leaving something out is the safe direction, so an exclusion counts whatever its source.
function excludedBy(profile: RecommendationProfile, terms: readonly string[]): AllowedQuestionId[] {
  return [
    ...limits.filter(id => written(readAnswer(profile, id)).some(entry => terms.includes(entry))),
    ...(terms.includes('surprises') ? chose(profile, 'gift.surprises', 'knowPlan').map(() => 'gift.surprises' as const) : []),
  ]
}

function termsOf(idea: Idea): string[] {
  return [
    ...(idea.cuisines ?? []), ...(idea.foods ?? []), ...(idea.activities ?? []),
    ...idea.tags.map(tag => 'optionId' in tag ? tag.optionId.toLowerCase() : tag.tag),
  ]
}

function matchedAnswers(profile: RecommendationProfile, idea: Idea): Answer[] {
  return interests.map(id => readAnswer(profile, id)).filter(answer => answer !== undefined).filter(answer => matches(answer, idea))
}

function matches(answer: Answer, idea: Idea) {
  const { options } = parts(answer.value)
  return idea.tags.some(tag => 'optionId' in tag
    ? tag.questionId === answer.questionId && options.includes(tag.optionId)
    : written(answer).includes(tag.tag))
}

function written(answer: Answer | undefined) {
  return answer ? parts(answer.value).written.map(entry => entry.toLowerCase()) : []
}

function chose(profile: RecommendationProfile, id: AllowedQuestionId, option: string): Answer[] {
  const answer = readAnswer(profile, id)
  return answer && parts(answer.value).options.includes(option) ? [answer] : []
}

// Entries used in the partner's own words. The index is the one in the answer, so IDs do not shift when one is removed.
function writtenIdeas(profile: RecommendationProfile, answer: Answer | undefined, terms: string[]) {
  const entries = answer?.value.type === 'list' ? answer.value.entries : []
  return entries.map((item, index): { item: string; index: number; blockers: Blocker[] } =>
    ({ item, index, blockers: excludedBy(profile, [item.toLowerCase(), ...terms]) }))
}

function ideaActions(
  category: 'dates' | 'gifts', profile: RecommendationProfile, open: Candidate[], referenceDate: number,
): Recommendation[] {
  const unchecked = readAnswer(profile, 'food.restrictions')?.source !== 'confirmed'
  return open.flatMap(({ idea, matched }) => {
    const decision = evaluatePolicy(matched, referenceDate, 'confirmFirst')
    if (decision.kind === 'ask') return []
    return [{
      id: idea.id,
      category,
      kind: 'action',
      title: idea.title,
      body: idea.body,
      because: decision.because,
      warnings: [...decision.warnings, ...(idea.foodRelated && unchecked ? ['plan.foodCheck' as const] : [])],
    }]
  })
}

function writtenActions(
  category: 'dates' | 'gifts', id: string, answer: Answer | undefined, entries: { item: string; index: number }[],
  referenceDate: number, texts: { title: InsightsMessageKey; body: InsightsMessageKey },
): Recommendation[] {
  if (!answer) return []
  const { kind, because, warnings } = evaluatePolicy([answer], referenceDate)
  if (kind === 'ask') return []
  return entries.map(({ item, index }) => ({
    id: `${id}.${index}`, category, kind, ...texts, values: { item }, because, warnings,
  }))
}

// One question per answer that needs asking, however many ideas rest on it.
function questionsFor(category: 'dates' | 'gifts', answers: Answer[], referenceDate: number): Recommendation[] {
  return sortRecommendations([...new Set(answers)].flatMap(answer => {
    const { kind, ask, because, warnings } = evaluatePolicy([answer], referenceDate)
    if (kind === 'action') return []
    return [{
      id: `${category === 'dates' ? 'date' : 'gift'}.ask.${answer.questionId}`,
      category, kind, title: 'plan.ask.title', prompt: ask, because, warnings,
    }]
  }))
}

function addNote(item: Recommendation, answers: Answer[], note: InsightsMessageKey, referenceDate: number): Recommendation {
  if (!answers.length) return item
  const { because, warnings } = evaluatePolicy(answers, referenceDate)
  return {
    ...item,
    because: [...item.because, ...because],
    warnings: [...new Set([...item.warnings, note, ...warnings])],
  }
}
