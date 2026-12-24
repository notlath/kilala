import { Fragment, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import AnswerEditor from '../components/AnswerEditor'
import AnswerPrompt from '../components/AnswerPrompt'
import AnswerSummary from '../components/AnswerSummary'
import AskList from '../components/AskList'
import Icon from '../components/Icon'
import SectionFlow from '../components/SectionFlow'
import { findQuestion, questions, sections, type QuestionId } from '../catalog'
import { formatDay } from '../i18n/format'
import type { ScreenProps } from './ScreenProps'

type DiscoverProps = ScreenProps & {
  resume: QuestionId | null
  onResume: (questionId: QuestionId | null) => void
}

export default function Discover({ resume, onResume, ...screen }: DiscoverProps) {
  const { t, locale, guest } = screen
  const [open, setOpen] = useState(resume !== null)
  const [moved, setMoved] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)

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
  return <>
    <h1 ref={title} tabIndex={-1}>{t('discover.title')}</h1>
    {open && resume
      ? <SectionFlow {...screen} questionId={resume} focusQuestion={moved} onMove={move} onClose={close}/>
      : <>
        <p>{t('discover.intro')}</p>
        {sections.map(section => {
          const steps = questions.filter(question => question.section === section.id)
          const answered = steps.flatMap(question => guest.answers[question.id] ?? [])
          const unfinished = steps.find(({ id }) => id === resume)
          const next = unfinished ?? steps.find(({ id }) => !guest.answers[id]) ?? steps[0]
          const state = unfinished || (answered.length && answered.length < steps.length) ? 'continue'
            : answered.length ? 'review' : 'start'
          return <section className="detail" key={section.id}>
            <h2>{t(section.title)}</h2>
            <p>{t('flow.answered', { answered: answered.length, total: steps.length })}</p>
            {answered.map(answer => {
              const question = findQuestion(answer.questionId)
              return <Fragment key={question.id}>
                <AnswerEditor {...screen} question={question} className="entry">
                  <span className="summary">
                    <b>{t(question.title)}</b>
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
        <AskList {...screen}/>
      </>}
  </>
}
