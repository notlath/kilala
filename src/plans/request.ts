import { findQuestion, type QuestionId } from '../catalog'
import { parts } from '../catalog/compare'
import { createTranslator, type Locale } from '../i18n'
import { dateIdeaMessages } from '../i18n/dateIdeas'
import { dateIdeas, type Recommendation } from '../recommend'
import type { BudgetBand, Setting, TimeBand } from '../recommend/catalog'
import { matchedAnswers } from '../recommend/ideas'
import type { Answer, Guest } from '../store/records'
import { foodOf, mayContain, namesFood } from './food'

// Everything that leaves the device for one AI plan, and nothing else. See docs/adr/0003-limit-what-ai-plans-send.md.
export type PlanRequest = {
  language: Locale
  idea: { title: string; body: string; budget: BudgetBand; time: TimeBand; setting: Setting }
  answers: { questionId: QuestionId; entries: string[] }[]
}

export const partnerWords: Record<Locale, string> = { en: 'your partner', fil: 'partner mo' }

// Null when the suggestion gets no AI plan: a question, a gift, the partner's own words,
// or a food idea whose saved restrictions cannot all be sent, are not all recognized, or rule out a food the idea is known for.
export function planRequest(
  item: Recommendation, guest: Pick<Guest, 'partner' | 'answers' | 'flags'>, language: Locale,
): PlanRequest | null {
  const idea = item.kind === 'action' && dateIdeas.find(({ id }) => id === item.id)
  if (!idea) return null
  const t = createTranslator(language, { nickname: partnerWords[language], pronouns: null }, dateIdeaMessages)
  const nickname = comparable(guest.partner.nickname)
  const { 'food.restrictions': restrictions, 'food.dislikes': dislikes } = guest.answers
  const avoided = idea.foodRelated && restrictions ? writtenIn(restrictions) : []
  const disliked = idea.foodRelated && dislikes ? writtenIn(dislikes) : []
  if (avoided.some(entry => namesPartner(entry) || !foodOf(entry))) return null
  const title = t(idea.title)
  const body = t(idea.body)
  if (mayContain(title, avoided) || mayContain(body, avoided)) return null
  // Both ways round, because an idea can list "shellfish" where the partner avoids shrimp, or the reverse.
  if (idea.foods?.some(food => mayContain(food, avoided) || mayContain(avoided.join(', '), [food]))) return null

  // Matched again here, because the reasons of a suggestion also hold answers that only added a reminder.
  const matched = matchedAnswers(guest, idea)
  const sent = idea.foodRelated
    ? [...matched, restrictions, dislikes].filter(answer => answer !== undefined)
    : matched.filter(({ questionId }) => findQuestion(questionId).section !== 'food')
  return {
    language,
    idea: { title, body, budget: idea.budget, time: idea.time, setting: idea.setting },
    answers: sent.filter(({ source }) => source === 'confirmed')
      .map(answer => ({ questionId: answer.questionId, entries: entriesOf(answer) }))
      .filter(({ entries }) => entries.length),
  }

  function entriesOf(answer: Answer) {
    const question = findQuestion(answer.questionId)
    const chosen = parts(answer.value).options
    const isLimit = answer === restrictions || answer === dislikes
    const labels = 'options' in question ? question.options.filter(({ id }) => chosen.includes(id)).map(({ label }) => t(label)) : []
    return [...labels, ...writtenIn(answer).filter(entry => !namesPartner(entry) && (isLimit || !ruledOut(entry)))]
  }

  // Restrictions and dislikes come before favorites, so the AI never sees a favorite that they rule out.
  function ruledOut(entry: string) {
    return mayContain(entry, avoided) || namesFood(entry, disliked)
  }

  function namesPartner(entry: string) {
    return nickname ? comparable(entry).includes(nickname) : entry.includes(guest.partner.nickname)
  }
}

// Ignore accents and separators on both sides of the nickname check.
function comparable(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\p{M}\p{Pd}\s.'’‘ʼ]/gu, '')
}

function writtenIn(answer: Answer) {
  return parts(answer.value).written
}
