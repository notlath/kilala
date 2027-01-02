import { parts } from '../catalog/compare'
import type { Guest } from '../store/records'
import { checkedPlan, planText } from './check'
import { mayContain, mentions, namesFood } from './food'
import type { PlanRequest } from './request'

export function planExclusions(answers: Guest['answers']) {
  function entries(id: 'habit.boundaries' | 'comm.uncomfortable' | 'food.dislikes' | 'food.restrictions') {
    const answer = answers[id]
    return answer ? parts(answer.value).written : []
  }
  return {
    privateTopics: [...entries('habit.boundaries'), ...entries('comm.uncomfortable')],
    dislikes: entries('food.dislikes'),
    restrictions: entries('food.restrictions'),
  }
}

// Keep this separate from the approved request. A null result needs fresh approval, never a model retry.
export function checkedPlanOnDevice(value: unknown, approved: PlanRequest, exclusions: ReturnType<typeof planExclusions>) {
  const plan = checkedPlan(value, approved)
  if (!plan) return null
  const text = planText(plan)
  if (mayContain(text, exclusions.restrictions) || namesFood(text, exclusions.dislikes)) return null
  if (exclusions.privateTopics.some(entry => mentionsTopic(text, entry))) return null
  return plan
}

const holdingHands = [
  'hold hands', 'holding hands', 'hand in hand', 'hold your partner’s hand', 'holding your partner’s hand',
  'hawak-kamay', 'maghawak-kamay', 'magkahawak-kamay', 'hawakan ang kamay',
]
// Free text can only be checked for known phrases and literal matches. Keep the reminder on accepted plans.
const topics = [
  ['salary', 'paycheck', 'sahod', 'sweldo', 'suweldo'],
  ['money', 'pera', 'finances', 'pinansya'],
  ['politics', 'political', 'pulitika', 'politika'],
  ['religion', 'relihiyon'],
  ['family', 'pamilya'],
  ['work', 'trabaho', 'job'],
  ['past relationship', 'previous relationship', 'dating karelasyon', 'ex', 'exes'],
  ['marriage', 'wedding', 'getting married', 'kasal', 'magpakasal', 'magpapakasal'],
  ['photo', 'picture', 'selfie', 'larawan', 'litrato', 'kuha ng litrato', 'magpicture'],
  ['surprise', 'sorpresa', 'sorpresahin', 'surpresa', 'surpresahin'], ['health', 'kalusugan'],
  ['crowd', 'crowded', 'maraming tao', 'matao', 'siksikan'],
  ['loud noise', 'loud music', 'maingay', 'ingay', 'malakas na musika'],
  ['hug', 'hugging', 'yakap', 'yakapin', 'yumakap', 'yayakapin'], ['kiss', 'kissing', 'halik', 'halikan', 'humalik', 'hahalikan'], ['touch', 'touching', 'hawak', 'hawakan', ...holdingHands], holdingHands,
  ['deep water', 'malalim na tubig'], ['swim', 'swimming', 'langoy', 'lumangoy'], ['dance', 'dancing', 'sayaw', 'sumayaw', 'sayawan'], ['after dark', 'before dark', 'magpagabi', 'gabi', 'gumabi'],
  ['message', 'mensahe'], ['call', 'tawag', 'tumawag'],
]

// Everyday phrases that hold a topic word without being about the topic.
const phrases = /\b(?:(?:personal|final|finishing|special) touch(?:es)?|works? (?:of art|for|best|well))\b/gi

// The words around the topic in simple limits, such as "No karaoke, please" and "Ayaw niya ng karaoke".
const before = /^(?:(?:please|no|not|never|avoids?|hates?|dislikes?|do(?:es)?n['’]?t|like|want|to|walang|bawal|huwag|wag|ayaw|ayoko|hindi|gusto|niya|ko|ng|ang|sa|talking about|my)[\s,]+)+/i
const after = /(?:[\s,]+(?:please|po|in public|sa publiko))*[\s.!]*$/i

function mentionsTopic(plan: string, entry: string) {
  const text = plan.replace(phrases, '')
  const topic = entry.replace(after, '').replace(before, '')
  return namesFood(text, [topic]) || topics.some(names => mentions(entry, names) && mentions(text, names))
}
