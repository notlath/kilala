import AnswerEditor from '../components/AnswerEditor'
import AnswerEntry from '../components/AnswerEntry'
import AskList from '../components/AskList'
import Icon from '../components/Icon'
import { questions } from '../catalog'
import type { ScreenProps } from './ScreenProps'

export default function Today({ editorOpen, ...screen }: ScreenProps & { editorOpen: boolean }) {
  const { t, guest } = screen
  const [question] = questions
  const answer = guest.answers[question.id]
  const learned = questions.filter(({ id, section }) => guest.answers[id] && section !== 'learn')
  const state = !answer ? 'unanswered' : answer.source === 'guess' ? 'guess' : 'known'
  return <>
    <h1>{t('today.title')}</h1>
    <section className="landscape">
      <h2>{t(question.title)}</h2>
      <p>{t(`today.${state}`)}</p>
      <blockquote>“{t(question.ask)}”</blockquote>
      <AnswerEditor {...screen} question={question} className="primary" defaultOpen={editorOpen}>
        {t(answer ? 'answer.edit' : 'answer.open')} <Icon name="arrow"/>
      </AnswerEditor>
    </section>
    <AskList {...screen}/>
    {learned.length > 0 && <section className="learned">
      <h2>{t('today.learned')}</h2>
      {learned.map(item => <AnswerEntry key={item.id} {...screen} question={item}/>)}
    </section>}
  </>
}
