import { useEffect, useState } from 'react'
import AnswerEditor from '../components/AnswerEditor'
import AskList from '../components/AskList'
import Icon from '../components/Icon'
import { createLazyScreen } from '../components/LazyScreen'
import type { QuestionId } from '../catalog'
import { dashboard } from '../catalog/dashboard'
import type { ScreenProps } from './ScreenProps'

const TodayDetails = createLazyScreen(() => import('../components/TodayDetails'))

type TodayProps = ScreenProps & { editorOpen: boolean; resume: QuestionId | null }

export default function Today({ editorOpen, resume, ...screen }: TodayProps) {
  const { t, guest } = screen
  const [today, setToday] = useState(() => new Date())
  // A tab left open overnight must not keep counting from yesterday.
  useEffect(() => {
    const refresh = () => setToday(new Date())
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  const overview = dashboard({ answers: guest.answers, flags: guest.flags, resume }, today)
  const { next } = overview
  return <>
    <h1>{t('today.title')}</h1>
    <section className="landscape">
      <h2>{t(next ? next.question.title : 'today.done')}</h2>
      <p>{t(next ? `today.${next.reason}` : 'today.doneHint')}</p>
      {next && <>
        <blockquote>“{t(next.question.ask)}”</blockquote>
        <AnswerEditor {...screen} question={next.question} className="primary" defaultOpen={editorOpen}>
          {t(guest.answers[next.question.id] ? 'answer.edit' : 'answer.open')} <Icon name="arrow"/>
        </AnswerEditor>
      </>}
    </section>
    <AskList {...screen}/>
    <TodayDetails {...screen} overview={overview}/>
  </>
}
