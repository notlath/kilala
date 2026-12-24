import { useContext, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Dialog, DialogBackdrop, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import type { Locale, MessageKey, Translate } from '../i18n'
import { Session } from '../session'
import { erase } from '../store/erase'

export type DeleteProps = { profileId: string; restart: (message: MessageKey | null, locale?: Locale | null) => void }

export default function DeleteData({ t, locale, profileId, restart }: DeleteProps & { t: Translate; locale: Locale }) {
  const { temporary } = useContext(Session)
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'ready' | 'working' | 'failed' | 'partial'>('ready')
  const confirm = async () => {
    if (temporary) return restart('privacy.ended', locale)
    setState('working')
    const result = await erase(profileId, state === 'partial')
    if (result === 'deleted') return restart('privacy.deleted', locale)
    setState(result)
  }
  const locked = state === 'working' || state === 'partial'
  const action = temporary ? 'privacy.clear' : 'privacy.confirm'
  return <Dialog open={open} onOpenChange={(next, details) => {
    if (!next && locked) return details.cancel()
    setOpen(next)
    setState('ready')
  }}>
    <DialogTrigger className="edit failure">{t(temporary ? 'privacy.end' : 'privacy.delete')}</DialogTrigger>
    <DialogBackdrop className="shade"/>
    <DialogContent className="sheet compact">
      <DialogTitle>{t(temporary ? 'privacy.endTitle' : 'privacy.title')}</DialogTitle>
      <p>{t(temporary ? 'privacy.endDetail' : 'privacy.records')}</p>
      {!temporary && <p>{t('privacy.offline')}</p>}
      {state === 'working' && <p aria-live="polite">{t('privacy.working')}</p>}
      {(state === 'failed' || state === 'partial') && <p role="alert" className="failure">{t(`privacy.${state}`)}</p>}
      {!locked && <Button className="primary" onClick={() => setOpen(false)}>{t('privacy.cancel')}</Button>}
      <Button className="edit failure" disabled={state === 'working'} focusableWhenDisabled onClick={confirm}>
        {t(state === 'ready' || state === 'working' ? action : 'recovery.retry')}
      </Button>
    </DialogContent>
  </Dialog>
}
