import { Button } from '@ui-sdk/react/button'
import { findQuestion } from '../catalog'
import type { MessageKey, Translate } from '../i18n'
import type { Blocker, InsightsMessageKey } from '../recommend'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerSummary from './AnswerSummary'

type PlanBlockersProps = {
  t: Translate<MessageKey | InsightsMessageKey>
  screen: ScreenProps
  blockers: Blocker[]
  onAny: (filter: 'budget' | 'time') => void
}

// Says what removed every matching idea, and offers the control that brings some back.
export default function PlanBlockers({ t, screen, blockers, onAny }: PlanBlockersProps) {
  return <div className="detail">
    <p>{t('plan.empty')}</p>
    {blockers.map(blocker => {
      if (blocker === 'budget' || blocker === 'time') return <div className="because" key={blocker}>
        <p>{t(`plan.${blocker}`)}</p>
        <Button className="edit" onClick={() => onAny(blocker)}>{t(blocker === 'budget' ? 'plan.empty.anyBudget' : 'plan.empty.anyTime')}</Button>
      </div>
      const question = findQuestion(blocker)
      const answer = screen.guest.answers[blocker]
      return <div className="because" key={blocker}>
        <p>{t(question.title)}</p>
        {answer && <AnswerSummary t={screen.t} locale={screen.locale} answer={answer}/>}
        <AnswerEditor {...screen} question={question} className="edit">{t('answer.edit')}</AnswerEditor>
      </div>
    })}
  </div>
}
