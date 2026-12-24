import type { Question, Source } from '../catalog'
import type { Translate } from '../i18n'

type AnswerPromptProps = { t: Translate; question: Question; source: Source | null }

// Shown wherever the guest sees an answer that still needs a conversation.
export default function AnswerPrompt({ t, question, source }: AnswerPromptProps) {
  if (!source || source === 'confirmed') return null
  const confirm = question.sourcePolicy === 'confirmedOnly'
  if (source === 'observed' && !confirm) return null
  return <p className="answer-prompt">
    {t(confirm ? 'answer.prompt.confirm' : 'answer.prompt.guess', { question: t(question.ask) })}
  </p>
}
