import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { useContext } from 'react'
import { aiPlan } from '../i18n/aiPlan'
import { Session } from '../session'
import type { LanguageProps } from './LanguageControl'

export default function PlanSetting({ locale }: LanguageProps) {
  const session = useContext(Session)
  return <div className="answer-choices">
    <label>
      <Checkbox checked={session.aiPlans} onCheckedChange={next => session.setAiPlans(next === true)}
        aria-describedby="plan-sharing">
        <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
      </Checkbox>
      {aiPlan[locale].setting}
    </label>
    <p id="plan-sharing">{aiPlan[locale].explanation}</p>
  </div>
}
