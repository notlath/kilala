import { useContext, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Toggle } from '@ui-sdk/react/toggle'
import type { Question } from '../catalog'
import { takesSource } from '../catalog/validate'
import type { ScreenProps } from '../screens/ScreenProps'
import { Session } from '../session'
import { saveFlag } from '../store'
import Recovery from './Recovery'

type AskControlProps = Pick<ScreenProps, 't' | 'guest' | 'subject' | 'onFlagged'> & {
  question: Question
  // Offers only removal, for a question that is already on the list.
  remove?: boolean
}

export default function AskControl({ t, guest, subject, onFlagged, question, remove }: AskControlProps) {
  const session = useContext(Session)
  const [failed, setFailed] = useState(false)
  const flagged = guest.flags.includes(question.id)
  const change = async (temporary = session.temporary) => {
    setFailed(false)
    const result = await saveFlag(guest.partner, question.id, !flagged, temporary)
    if (result.status === 'storage-failure') return setFailed(true)
    onFlagged(question.id, !flagged)
  }
  // Facts and answers about the guest take no source, and there is nothing to ask the partner about them.
  if (!takesSource(question, subject.role)) return null
  return <div className="ask">
    {remove
      ? <Button className="edit" aria-label={`${t('ask.remove')}: ${t(question.title)}`} onClick={() => change()}>{t('ask.remove')}</Button>
      : <Toggle className="edit" pressed={flagged} onPressedChange={() => { change() }}>{t('ask.add')}</Toggle>}
    {failed && <>
      <p role="alert" className="failure">{t('ask.failed')}</p>
      <Recovery t={t} retry={() => change()} resume={() => change(true)}/>
    </>}
  </div>
}
