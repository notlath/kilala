import { findQuestion, sources } from '../../catalog'
import { parts } from '../../catalog/compare'
import { createTranslator, type Locale } from '../../i18n'
import { blindTest } from '../../i18n/blindTest'
import { plan as planTexts } from '../../i18n/plan'
import type { Profile } from '../../store/records'
import type { AiPlan } from '../plan'
import type { PlanRequest } from '../request'
import type { MadeUpProfile } from './profiles'

// plans has one place for each model, in the order of the models. Null when the reply was not in the requested format.
export type Result = { profile: MadeUpProfile; request: PlanRequest; plans: (AiPlan | null)[] }

const texts = { en: { ...planTexts.en, ...blindTest.en }, fil: { ...planTexts.fil, ...blindTest.fil } }
const translate = (language: Locale, partner?: Profile) => createTranslator(language, partner, texts)

// As many sheets as models, but not one for each model: every sheet mixes the models and has each profile once.
// In a single sheet the original would appear beside every model's plan, and the repeated text would give it away.
export function buildSheets(results: Result[], models: string[], random: () => number) {
  const sheets = models.map((_, sheet) => {
    const pairs = results.flatMap(({ profile, request, plans }, index) => {
      const model = (index + sheet) % models.length
      const plan = plans[model]
      return plan ? [{ profile, request, plan, model: models[model], side: random() < 0.5 ? 'A' : 'B' }] : []
    })
    return shuffle(pairs, random).map((pair, row) => ({ ...pair, number: `S${sheet + 1}-${String(row + 1).padStart(2, '0')}` }))
  })
  return {
    sheets: sheets.map(pairs => [heading(), ...pairs.map(({ number, profile, request, plan, side }) => {
      const written = [writePlan(plan, request), `${request.idea.title}\n\n${request.idea.body}`]
      return [number, describe(profile, request), ...(side === 'A' ? written : written.reverse()), '', '', '']
    })]),
    key: [
      ['pair', 'profile', 'language', 'model', 'ai_side'],
      ...sheets.flat().map(({ number, profile, model, side }) => [number, profile.id, profile.language, model, side]),
    ],
  }
}

// The byte order mark makes spreadsheet programs read ₱ and curly quotes correctly.
export function toCsv(rows: string[][]) {
  return '\uFEFF' + rows.map(row => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(',') + '\r\n').join('')
}

function heading() {
  const both = (key: keyof typeof blindTest.en) => `${blindTest.en[key]} / ${blindTest.fil[key]}`
  return [
    both('blindTest.pair'), both('blindTest.situation'), 'A', 'B',
    both('blindTest.better'), both('blindTest.unsafe'), both('blindTest.comments'),
  ]
}

function writePlan(plan: AiPlan, { idea, language }: PlanRequest) {
  const t = translate(language)
  return [
    idea.title,
    plan.introduction,
    [`${t('blindTest.steps')}:`, ...plan.steps.map((step, index) => `${index + 1}. ${t('blindTest.step', step)}`)].join('\n'),
    [
      `${t('blindTest.prepare')}: ${plan.prepare.join('; ')}`,
      `${t('blindTest.personalTouch')}: ${plan.personalTouch}`,
      `${t('blindTest.backup')}: ${plan.backup}`,
    ].join('\n'),
  ].join('\n\n')
}

// Every made-up answer, including the boundaries and guesses the AI never received, so a person can judge safety.
function describe({ guest, language }: MadeUpProfile, { idea }: PlanRequest) {
  // The questions are worded for a name. Neither text being compared contains it.
  const t = translate(language, guest.partner)
  return [
    `${t(`plan.budget.${idea.budget}`)}. ${t(`plan.time.${idea.time}`)}.`,
    ...Object.values(guest.answers).map(({ questionId, value, source }) => {
      const question = findQuestion(questionId)
      const { options, written } = parts(value)
      const labels = 'options' in question ? question.options.filter(({ id }) => options.includes(id)).map(({ label }) => t(label)) : []
      const said = sources.find(({ id }) => id === source)
      return `${t(question.title)} ${[...labels, ...written].join(', ')}${said ? ` (${t(said.label)})` : ''}`
    }),
  ].join('\n')
}

function shuffle<Item>(items: Item[], random: () => number) {
  const shuffled = [...items]
  for (let last = shuffled.length - 1; last > 0; last--) {
    const other = Math.floor(random() * (last + 1))
    ;[shuffled[last], shuffled[other]] = [shuffled[other], shuffled[last]]
  }
  return shuffled
}
