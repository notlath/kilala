import { needs } from '../catalog/needs'
import { evaluatePolicy, readAnswer } from './policy'
import type { CategoryRules, Recommendation, RecommendationProfile, SupportNotice } from './types'

const [underStress] = needs

const tips = {
  listen: { title: 'support.listen.title', body: 'support.listen.body' },
  practicalHelp: { title: 'support.practicalHelp.title', body: 'support.practicalHelp.body' },
  advice: { title: 'support.advice.title', body: 'support.advice.body' },
  timeAlone: { title: 'support.timeAlone.title', body: 'support.timeAlone.body' },
  comfort: { title: 'support.comfort.title', body: 'support.comfort.body' },
  distraction: { title: 'support.distraction.title', body: 'support.distraction.body' },
} as const

export const supportReferral: SupportNotice = {
  id: 'support.referral',
  title: 'support.referral.title',
  body: 'support.referral.body',
}

export function supportDefault(profile: RecommendationProfile): SupportNotice | null {
  const answer = readAnswer(profile, 'need.underStress')
  const known = answer?.value.type === 'multi' && answer.value.options.length > 0
  return known ? null : { id: 'support.default', title: 'support.default.title', body: 'support.default.body' }
}

export const support: CategoryRules = (profile, context) => {
  const { referenceDate } = context
  const results: Recommendation[] = []

  const stress = readAnswer(profile, 'need.underStress')
  if (stress?.value.type === 'multi' && stress.value.options.length) {
    const chosen = stress.value.options
    const decision = evaluatePolicy([stress], referenceDate)
    if (decision.kind === 'ask') {
      results.push({
        id: 'support.matched.ask',
        category: 'support',
        kind: 'ask',
        title: 'support.ask.title',
        prompt: decision.ask,
        because: decision.because,
        warnings: decision.warnings,
      })
    }
    if (decision.kind === 'action') {
      for (const option of underStress.options.filter(candidate => chosen.includes(candidate.id))) {
        results.push({
          id: `support.matched.${option.id}`,
          category: 'support',
          kind: 'action',
          ...tips[option.id],
          because: decision.because,
          warnings: decision.warnings,
        })
      }
      if (!chosen.includes('advice')) {
        results.push({
          id: 'support.noAdvice',
          category: 'support',
          kind: 'action',
          title: 'support.noAdvice.title',
          body: 'support.noAdvice.body',
          because: decision.because,
          warnings: decision.warnings,
        })
      }
    }
  }

  const asks = readAnswer(profile, 'need.asksForSupport')
  const signs = readAnswer(profile, 'need.stressSigns')
  const asksQuietly = asks?.value.type === 'single'
    && (asks.value.option === 'quiet' || asks.value.option === 'doesNotAsk')
  if (asksQuietly && signs?.value.type === 'list' && signs.value.entries.length) {
    const decision = evaluatePolicy([asks, signs], referenceDate)
    for (const [index, entry] of signs.value.entries.entries()) {
      results.push({
        id: `support.quietSignals.${index}`,
        category: 'support',
        kind: 'action',
        title: 'support.quietSignals.title',
        body: 'support.quietSignals.body',
        values: { sign: entry },
        because: decision.because,
        warnings: decision.warnings,
      })
    }
  }

  const load = readAnswer(profile, 'need.currentLoad')
  const activeLoad = load?.value.type === 'multi'
    ? load.value.options.filter(id => id !== 'nothingUnusual')
    : []
  if (load && activeLoad.length) {
    const decision = evaluatePolicy([load], referenceDate)
    results.push({
      id: 'support.load',
      category: 'support',
      kind: 'action',
      title: 'support.load.title',
      body: 'support.load.body',
      because: decision.because,
      warnings: decision.warnings,
    })
  }

  return results
}
