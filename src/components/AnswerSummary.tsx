import { findQuestion, sources, type AnswerValue, type QuestionId, type Source } from '../catalog'
import type { Translate } from '../i18n'

type AnswerSummaryProps = {
  t: Translate
  answer: { questionId: QuestionId; value: AnswerValue; source: Source | null }
}

export default function AnswerSummary({ t, answer }: AnswerSummaryProps) {
  const chosen = findQuestion(answer.questionId).options.filter(option => answer.value.options.includes(option.id))
  const source = sources.find(({ id }) => id === answer.source)
  return <>
    <span className="answer-value">{chosen.map(option => t(option.label)).join(' · ')}</span>
    {source && <span className={'source ' + source.id}>{t(source.label)}</span>}
  </>
}
