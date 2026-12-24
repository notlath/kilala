import type { Question } from '../catalog'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerSummary from './AnswerSummary'
import Icon from './Icon'
import ProjectionPrompt from './ProjectionPrompt'

export default function AnswerEntry({ question, ...screen }: ScreenProps & { question: Question }) {
  const answer = screen.guest.answers[question.id]
  return <>
    <AnswerEditor {...screen} question={question} className="entry">
      <span className="symbol"><Icon name="heart"/></span>
      <span className="summary">
        <b>{screen.t(`section.${question.section}`)}</b>
        {answer ? <AnswerSummary t={screen.t} locale={screen.locale} answer={answer}/> : <span>{screen.t('answer.unanswered')}</span>}
      </span>
      <Icon name="right"/>
    </AnswerEditor>
    <ProjectionPrompt t={screen.t} question={question} source={answer?.source ?? null}/>
  </>
}
