import { useContext, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { createTranslator } from '../i18n'
import { aiPlan } from '../i18n/aiPlan'
import { dateIdeaMessages } from '../i18n/dateIdeas'
import { dateIdeas } from '../recommend/catalog'
import type { ScreenProps } from '../screens/ScreenProps'
import { Session } from '../session'
import { dismissRemovedPlans } from '../store/plans'

// Explains each plan Kilala deleted. The idea can be gone too, so this does not sit on its card.
export default function RemovedPlans({ guest, locale }: ScreenProps) {
  const session = useContext(Session)
  const [failed, setFailed] = useState(false)
  const t = createTranslator(locale, guest.partner, aiPlan)
  const title = createTranslator(locale, guest.partner, dateIdeaMessages)

  async function dismiss() {
    try {
      if (!session.temporary) await dismissRemovedPlans(guest.partner.id)
      document.querySelector('main')?.focus({ preventScroll: true })
      session.updatePlans(current => ({ ...current, removedPlans: undefined }))
    } catch {
      setFailed(true)
    }
  }

  return <>
    {dateIdeas.filter(idea => guest.removedPlans?.[idea.id]).map(idea => <p key={idea.id}>
      {t(guest.removedPlans![idea.id] === 'limits' ? 'removedLimits' : 'removedUnsuitable', { idea: title(idea.title) })}
    </p>)}
    {failed && <p className="failure">{t('dismissFailed')}</p>}
    <Button className="edit" onClick={dismiss}>{t('dismiss')}</Button>
  </>
}
