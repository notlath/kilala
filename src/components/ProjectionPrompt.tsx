import type { Question, Source } from '../catalog'
import type { Translate } from '../i18n'

type ProjectionPromptProps = {
  t: Translate
  question: Question
  source: Source | null
}

export default function ProjectionPrompt({ t, question, source }: ProjectionPromptProps) {
  if (!question.projectionCheck || source !== 'guess') return null
  return <div className="projection-prompt">
    <p>{t('answer.guessAsk', { ask: t(question.ask) })}</p>
    <p>{t('answer.projection')}</p>
  </div>
}
