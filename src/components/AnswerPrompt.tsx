import type { Question, Source } from '../catalog'
import type { Translate } from '../i18n'

type AnswerPromptProps = {
  t: Translate
  question: Question
  source: Source | null
  // The screen already shows the question to ask.
  asked?: boolean
}

// Shown wherever the guest sees an answer that still needs a conversation.
export default function AnswerPrompt({ t, question, source, asked }: AnswerPromptProps) {
  const confirm = question.sourcePolicy === 'confirmedOnly'
  const ask = !asked && (source === 'guess' || (source === 'observed' && confirm))
  const projection = question.projectionCheck && source === 'guess'
  if (!ask && !projection) return null
  return <div className="answer-prompt">
    {ask && <p>{t(confirm ? 'answer.prompt.confirm' : 'answer.prompt.guess', { question: t(question.ask) })}</p>}
    {projection && <p>{t('answer.projection')}</p>}
  </div>
}
