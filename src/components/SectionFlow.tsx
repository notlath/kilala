import { useEffect, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { findQuestion, questions, type QuestionId } from '../catalog'
import type { AnswerDraft } from '../catalog/validate'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerForm from './AnswerForm'
import ProjectionPrompt from './ProjectionPrompt'

type SectionFlowProps = ScreenProps & {
  questionId: QuestionId
  // False when the section reopens on its own, so focus stays on the tab the user pressed.
  focusQuestion: boolean
  // null means the end of the section was reached.
  onMove: (questionId: QuestionId | null) => void
  onClose: () => void
}

export default function SectionFlow({
  t, locale, guest, questionId, focusQuestion, onSaved, onCleared, onKept, onMove, onClose,
}: SectionFlowProps) {
  const [drafts, setDrafts] = useState<Partial<Record<QuestionId, AnswerDraft>>>({})
  const heading = useRef<HTMLHeadingElement>(null)
  const question = findQuestion(questionId)
  const steps = questions.filter(({ section }) => section === question.section)
  const index = steps.findIndex(({ id }) => id === questionId)
  useEffect(() => { if (focusQuestion) heading.current?.focus() }, [focusQuestion, questionId])

  const leave = (next: QuestionId | null, unsaved?: AnswerDraft) => {
    setDrafts({ ...drafts, [questionId]: unsaved })
    onMove(next)
  }
  return <section className="detail">
    <Button className="edit" onClick={onClose}>{t('flow.sections')}</Button>
    <p>{t(`section.${question.section}`)} · {t('flow.position', { current: index + 1, total: steps.length })}</p>
    <h2 ref={heading} tabIndex={-1}>{t(question.title)}</h2>
    <AnswerForm key={questionId} t={t} locale={locale} subject={guest.partner} question={question}
      answer={guest.answers[questionId]} unsaved={drafts[questionId]} last={index === steps.length - 1}
      onSaved={onSaved}
      onCleared={() => { onCleared(questionId); heading.current?.focus() }}
      onKeep={current => { onKept(questionId, current); heading.current?.focus() }}
      onBack={index > 0 ? unsaved => leave(steps[index - 1].id, unsaved) : undefined}
      onNext={() => leave(steps[index + 1]?.id ?? null)}/>
    <ProjectionPrompt t={t} question={question} source={guest.answers[questionId]?.source ?? null}/>
  </section>
}
