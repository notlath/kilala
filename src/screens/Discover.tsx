import { Fragment, useEffect, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'
import AnswerEditor from '../components/AnswerEditor'
import AnswerPrompt from '../components/AnswerPrompt'
import AnswerSummary from '../components/AnswerSummary'
import AskList from '../components/AskList'
import Icon from '../components/Icon'
import SectionFlow from '../components/SectionFlow'
import { findQuestion, questions, sections, type Question, type QuestionId, type Role } from '../catalog'
import { selfQuestions } from '../catalog/self'
import { formatDay } from '../i18n/format'
import type { SelfTitles } from '../i18n/self'
import type { ScreenProps } from './ScreenProps'

type DiscoverProps = ScreenProps & {
  onSubject: (role: Role) => void
  resume: QuestionId | null
  onResume: (questionId: QuestionId | null) => void
}

const subjects = ['partner', 'self'] as const

export default function Discover({ onSubject, resume, onResume, ...screen }: DiscoverProps) {
  const { t, locale, subject, answers } = screen
  const self = subject.role === 'self'
  const available = self ? selfQuestions : questions
  const [open, setOpen] = useState(resume !== null)
  const [moved, setMoved] = useState(false)
  const [selfTitles, setSelfTitles] = useState<SelfTitles | null>(null)
  const [failed, setFailed] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const titleOf = (question: Question) => (self && selfTitles?.[locale][question.id]) || t(question.title)

  const loadSelf = () => import('../i18n/self').then(text => setSelfTitles(text.self), () => setFailed(true))
  useEffect(() => { if (self) loadSelf() }, [self])

  const close = () => {
    setOpen(false)
    title.current?.focus()
  }
  const move = (next: QuestionId | null) => {
    onResume(next)
    if (!next) return close()
    setMoved(true)
    setOpen(true)
  }
  const waiting = self && !selfTitles
  const current = open && available.some(({ id }) => id === resume) ? resume : null
  return <>
    <h1 ref={title} tabIndex={-1}>{t(self ? 'discover.selfTitle' : 'discover.title')}</h1>
    {(!current || (waiting && failed)) && <Field className="subject">
      <FieldLabel>{t('discover.subject')}</FieldLabel>
      {/* The overview stays in view after a change, so focus stays on this control. */}
      <SegmentedControl value={subject.role} onValueChange={role => {
        if (!role) return
        setOpen(false)
        onSubject(role)
      }}>
        {subjects.map(role => <SegmentedControlItem key={role} value={role}>{t(`discover.${role}`)}</SegmentedControlItem>)}
      </SegmentedControl>
    </Field>}
    {waiting && !failed && <p>{t('shell.loading')}</p>}
    {waiting && failed && <>
      <p role="alert" className="failure">{t('discover.selfFailed')}</p>
      <Button className="primary" onClick={() => {
        setFailed(false)
        title.current?.focus()
        loadSelf()
      }}>{t('shell.retry')}</Button>
    </>}
    {!waiting && current && <SectionFlow {...screen} questionId={current} available={available} title={titleOf}
      focusQuestion={moved} onMove={move} onClose={close}/>}
    {!waiting && !current && <>
      <p>{t(self ? 'discover.selfIntro' : 'discover.intro')}</p>
      {sections.map(section => {
        const steps = available.filter(question => question.section === section.id)
        if (!steps.length) return null
        const answered = steps.flatMap(question => answers[question.id] ?? [])
        const unfinished = steps.find(({ id }) => id === resume)
        const next = unfinished ?? steps.find(({ id }) => !answers[id]) ?? steps[0]
        const state = unfinished || (answered.length && answered.length < steps.length) ? 'continue'
          : answered.length ? 'review' : 'start'
        return <section className="detail" key={section.id}>
          <h2>{t(section.title)}</h2>
          <p>{t('flow.answered', { answered: answered.length, total: steps.length })}</p>
          {answered.map(answer => {
            const question = findQuestion(answer.questionId)
            return <Fragment key={question.id}>
              <AnswerEditor {...screen} question={question} title={titleOf(question)} className="entry">
                <span className="summary">
                  <b>{titleOf(question)}</b>
                  <AnswerSummary t={t} locale={locale} answer={answer}/>
                  <span>{t('answer.updated', { date: formatDay(locale, answer.updatedAt) })}</span>
                </span>
                <Icon name="right"/>
              </AnswerEditor>
              <AnswerPrompt t={t} question={question} source={answer.source}/>
            </Fragment>
          })}
          <Button className="primary" onClick={() => move(next.id)}>
            {t(`flow.${state}`, { section: t(section.title) })}
          </Button>
        </section>
      })}
      {!self && <AskList {...screen}/>}
    </>}
  </>
}
