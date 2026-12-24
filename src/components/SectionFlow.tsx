import { useEffect, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { findQuestion, type Question, type QuestionId } from '../catalog'
import type { AnswerDraft } from '../catalog/validate'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerForm from './AnswerForm'
import AskControl from './AskControl'

type SectionFlowProps = ScreenProps & {
  questionId: QuestionId
  // Every question this person is asked, in any section.
  available: readonly Question[]
  title: (question: Question) => string
  // False when the section reopens on its own, so focus stays on the tab the user pressed.
  focusQuestion: boolean
  // null means the end of the section was reached.
  onMove: (questionId: QuestionId | null) => void
  onClose: () => void
}

export default function SectionFlow({
  t, locale, guest, subject, answers, questionId, available, title, focusQuestion, onSaved, onCleared, onFlagged, onKept, onMove, onClose,
}: SectionFlowProps) {
  const [busy, setBusy] = useState(false)
  const [drafts, setDrafts] = useState<Partial<Record<QuestionId, AnswerDraft>>>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const question = findQuestion(questionId)
  const steps = available.filter(({ section }) => section === question.section)
  const index = steps.findIndex(({ id }) => id === questionId)
  useEffect(() => { if (focusQuestion) heading.current?.focus() }, [focusQuestion, questionId])

  const leave = (next: QuestionId | null, unsaved?: AnswerDraft) => {
    setDrafts({ ...drafts, [questionId]: unsaved })
    onMove(next)
  }
  return <section className="detail">
    <Button className="edit" disabled={busy} focusableWhenDisabled onClick={onClose}>{t('flow.sections')}</Button>
    <p>{t(`section.${question.section}`)} · {t('flow.position', { current: index + 1, total: steps.length })}</p>
    <h2 ref={heading} tabIndex={-1}>{title(question)}</h2>
    <AnswerForm onBusyChange={setBusy} key={questionId} t={t} locale={locale} subject={subject} question={question}
      answer={answers[questionId]} unsaved={drafts[questionId]} last={index === steps.length - 1}
      onSaved={onSaved}
      onCleared={() => { onCleared(questionId); heading.current?.focus() }}
      onKeep={current => { onKept(questionId, current); heading.current?.focus() }}
      onBack={index > 0 ? unsaved => leave(steps[index - 1].id, unsaved) : undefined}
      onNext={() => leave(steps[index + 1]?.id ?? null)}
      ask={<AskControl t={t} guest={guest} subject={subject} onFlagged={onFlagged} question={question}/>}/>
  </section>
}
