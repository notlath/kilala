import { needs } from '../catalog/needs'
import type { CategoryRules } from './types'

const [underStress] = needs

const tips = {
  listen: { title: 'support.listen.title', body: 'support.listen.body' },
  practicalHelp: { title: 'support.practicalHelp.title', body: 'support.practicalHelp.body' },
  advice: { title: 'support.advice.title', body: 'support.advice.body' },
  timeAlone: { title: 'support.timeAlone.title', body: 'support.timeAlone.body' },
  comfort: { title: 'support.comfort.title', body: 'support.comfort.body' },
  distraction: { title: 'support.distraction.title', body: 'support.distraction.body' },
} as const

export const support: CategoryRules = profile => {
  const answer = profile.answers['need.underStress']
  if (!answer) return []
  const because = [{ questionId: answer.questionId, value: answer.value, source: answer.source }]
  if (answer.source === 'guess') return [{
    id: 'support.matched.ask',
    category: 'support',
    kind: 'ask',
    title: 'support.ask.title',
    prompt: underStress.ask,
    because,
    warnings: ['recommendation.warning.guess'],
  }]
  return underStress.options.filter(option => answer.value.options.includes(option.id)).map(option => ({
    id: `support.matched.${option.id}`,
    category: 'support',
    kind: 'action',
    ...tips[option.id],
    because,
    warnings: answer.source === 'observed' ? ['recommendation.warning.observed'] : [],
  }))
}
