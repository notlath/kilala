import type { Question } from '../catalog'
import { formatDay } from '../i18n/format'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerPrompt from './AnswerPrompt'
import AnswerSummary from './AnswerSummary'
import Icon from './Icon'

export default function AnswerEntry({ question, ...screen }: ScreenProps & { question: Question }) {
  const answer = screen.guest.answers[question.id]
  return <>
    <AnswerEditor {...screen} question={question} className="entry">
      <span className="symbol"><Icon name="heart"/></span>
      <span className="summary">
        <b>{screen.t(question.title)}</b>
        {answer ? <>
          <AnswerSummary t={screen.t} locale={screen.locale} answer={answer}/>
          <span>{screen.t('answer.updated', { date: formatDay(screen.locale, answer.updatedAt) })}</span>
        </> : <span>{screen.t('answer.unanswered')}</span>}
      </span>
      <Icon name="right"/>
    </AnswerEditor>
    {answer && <AnswerPrompt t={screen.t} question={question} source={answer.source}/>}
  </>
}
