import { findQuestion, sources, type AnswerValue, type QuestionId, type Source } from '../catalog'
import type { Locale, Translate } from '../i18n'
import { formatCalendarDate } from '../i18n/format'

type AnswerSummaryProps = {
  t: Translate
  locale: Locale
  answer: { questionId: QuestionId; value: AnswerValue; source: Source | null }
}

export default function AnswerSummary({ t, locale, answer }: AnswerSummaryProps) {
  const source = sources.find(({ id }) => id === answer.source)
  return <>
    <span className="answer-value">{describe(t, locale, answer).join(' · ')}</span>
    {source && <span className={'source ' + source.id}>{t(source.label)}</span>}
  </>
}

function describe(t: Translate, locale: Locale, { questionId, value }: AnswerSummaryProps['answer']): string[] {
  if (value.type === 'text') return [value.text]
  if (value.type === 'list') return value.entries
  if (value.type === 'date') return [formatCalendarDate(locale, value)]
  if (value.type === 'dates') return value.entries.map(entry => `${entry.label}: ${formatCalendarDate(locale, entry)}`)
  const question = findQuestion(questionId)
  const options = 'options' in question ? question.options : []
  const chosen = value.type === 'single' ? [value.option] : value.options
  const labels = options.filter(option => chosen.includes(option.id)).map(option => t(option.label))
  return labels.concat(value.custom ?? [])
}
