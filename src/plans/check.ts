import { dateIdeaMessages } from '../i18n/dateIdeas'
import { dateIdeas } from '../recommend/catalog'
import { mayContain, mentionsFood, namesFood } from './food'
import { minutesFor, readPlan, type AiPlan } from './plan'
import type { PlanRequest } from './request'

export type PlanProblem = 'time' | 'price' | 'link' | 'phone' | 'clockTime' | 'date' | 'restriction' | 'dislike' | 'food'

const months = [
  'jan(?:uary)?', 'feb(?:ruary)?', 'mar(?:ch)?', 'apr(?:il)?', 'may', 'jun(?:e)?', 'jul(?:y)?', 'aug(?:ust)?',
  'sept?(?:ember)?', 'oct(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?',
  'enero', 'pebrero', 'marso', 'abril', 'mayo', 'hunyo', 'hulyo', 'agosto', 'setyembre', 'oktubre', 'nobyembre', 'disyembre',
].join('|')
// "May" is also Tagalog for "there is", as in "may 3 songs". It is the month when a particle or the end of the text follows.
const tagalogCount = /\b[Mm]ay\s+\d{1,2}\s+(?!(?:sa|ng|nang|at|ay|is|or|and|to|in|on|for|from|with|if|as|before|after|by)\b)\p{L}/gu
const numbers = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|hundred|thousand|\\p{L}+ty|isang|dalawang|tatlong|apat na|limang|anim na|pitong|walong|siyam na|sampung|\\p{L}*(?:mpung|daang?|libong?)'
const day = '\\d{1,2}(?:st|nd|rd|th)?'
const hour = '(?:\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)'
const spanishHour = '(?:dos|tres|k(?:uw|w|u)atro|singko|sais|siy?ete|otso|nuw?ebe|diyes|onse|dose)'
// "At seven" is a time only when nothing is counted, as in "at seven tables". A line break ends one part of the plan.
const ends = (next: string) => `(?=[^\\S\\n]*(?:$|[\\n.,;:!?)]|(?:${next})\\b))`
const afterHour = ends('and|or|to|on|for|with|sharp|tonight|tomorrow|today|then|so|before|after|near|by|at|sa|para|kayo|tayo|kami')
const afterDay = ends('(?:of|ng) (?:the |this |next |every |each |susunod na |bawat )?(?:month|buwan)|at|for|sa|para')
const patterns = {
  price: new RegExp(`[₱$€£]\\s*\\d|\\b(?:php|usd|p)\\s*\\d|\\b(?:\\d[\\d,.]*|${numbers})[\\s\\p{Pd}]*(?:pesos?|piso|php|usd|dollars?)\\b`, 'iu'),
  link: /https?:|www\.|\b[a-z0-9-]+\.[a-z]{2,}\b/iu,
  phone: /\+63|\b\d{10,11}\b|\b0\d{3}[ .-]\d{7}\b|\(\d{2,3}\)\s*\d{7,8}\b|\b(?:\(?\d{2,4}\)?[ .-]*)?\d{3,4}[ .-]\d{4}\b/u,
  clockTime: new RegExp([/\b\d{1,2}:\d{2}|\b\d{1,2}\s*(?:[ap]\.?\s*m\b|o['’]clock)|\b(?:alas?|alás)[\p{Pd}\s]+(?:\d{1,2}|una|dos|tres|k(?:uw|w|u)atro|singko|sais|siy?ete|otso|nuw?ebe|diyes|onse|dose)\b|\b(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:in the (?:morning|afternoon|evening)|at night|ng (?:umaga|tanghali|hapon|gabi))\b/iu.source,
    '\\b(?:at|by|around|before|after|until|till|from|12) (?:12 )?(?:noon|midnight)\\b',
    `(?<!\\blook(?:s|ing)? )\\bat (?!one with\\b)${hour}${afterHour}`,
    `\\b(?:half past|quarter (?:past|to)) ${hour}\\b`,
    // "Noon" alone is also Tagalog for "back then".
    '\\b(?:sa|ng|nang) tanghali\\b|\\btanghaling tapat\\b|\\b(?:mag)?hating ?gabi\\b',
    `\\bbandang (?:\\d{1,2}|una|${spanishHour})\\b|\\b(?:ng|nang|sa|mga) ${spanishHour}${afterHour}`,
  ].join('|'), 'iu'),
  date: new RegExp([
    `\\b(?:${months})[.\\s\\p{Pd}]+(?:a[\\s\\p{Pd}]+)?${day}\\b`,
    `\\b${day}\\s+(?:(?:ng|of)\\s+)?(?:${months})\\b`,
    '\\b\\d{1,4}[-/]\\d{1,2}[-/]\\d{1,4}\\b',
    '\\b(?:(?:0\\d|1[0-2])/[0-3]\\d|[0-3]\\d/(?:0\\d|1[0-2]))\\b',
    '\\b(?:on|by|until|before|after|sa|bago) (?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|[12]\\d|3[01])\\b',
    `\\b(?:on|by|until|before|after) the (?:\\d{1,2}(?:st|nd|rd|th)|(?:twenty|thirty)[ -](?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth))${afterDay}`,
    `\\bsa ika-?\\d{1,2}${afterDay}`,
    '\\bsa a[ -]?(?:\\d{1,2}|primero|kinse|be?inte|bente|trenta)\\b',
  ].join('|'), 'iu'),
}

export function planText({ introduction, steps, prepare, personalTouch, backup }: AiPlan) {
  return [introduction, ...steps.map(({ text }) => text), ...prepare, personalTouch, backup].join('\n')
}

// The rules in docs/ARCHITECTURE.md that can be checked from the request alone. An empty list does not prove a plan safe.
// Boundaries, uncomfortable topics and dislikes that were not sent have to be checked on the device, which knows them.
export function checkPlan(plan: AiPlan, request: PlanRequest): PlanProblem[] {
  const text = planText(plan)
  const nonFood = dateIdeas.some(idea => !idea.foodRelated && dateIdeaMessages[request.language][idea.title] === request.idea.title)
  const entries = (id: 'food.restrictions' | 'food.dislikes') =>
    request.answers.filter(({ questionId }) => questionId === id).flatMap(answer => answer.entries)
  const written = (Object.keys(patterns) as (keyof typeof patterns)[]).filter(problem => patterns[problem].test(
    problem === 'date' ? text.replace(tagalogCount, '') : text,
  ))
  return [
    ...(plan.steps.reduce((sum, { minutes }) => sum + minutes, 0) > minutesFor[request.idea.time] ? ['time' as const] : []),
    ...written,
    ...(nonFood && mentionsFood(text) ? ['food' as const] : []),
    ...(mayContain(text, entries('food.restrictions')) ? ['restriction' as const] : []),
    ...(namesFood(text, entries('food.dislikes')) ? ['dislike' as const] : []),
  ]
}

export function checkedPlan(value: unknown, details: PlanRequest) {
  const plan = readPlan(value)
  return plan && planText(plan).length <= 4000 && !checkPlan(plan, details).length ? plan : null
}
