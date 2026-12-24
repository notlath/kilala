import { useContext } from 'react'
import { Session } from '../session'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import DeleteData, { type DeleteProps } from '../components/DeleteData'
import Icon from '../components/Icon'
import LanguageControl, { type LanguageProps } from '../components/LanguageControl'

export default function Settings({ profileId, restart, ...language }: LanguageProps & DeleteProps) {
  const session = useContext(Session)
  const { t } = language
  return <Dialog>
    <DialogTrigger className="settings" aria-label={t('settings.title')}><Icon name="settings"/></DialogTrigger>
    <DialogBackdrop className="shade"/>
    <DialogContent className="sheet compact">
      <DialogTitle>{t('settings.title')}</DialogTitle>
      <DialogClose className="close" aria-label={t('settings.close')}><Icon name="close"/></DialogClose>
      <LanguageControl {...language}/>
      {session.temporary ? <p>{t('recovery.active')}</p> : <>
        <p>{t('privacy.scope')}</p>
        <p>{t('privacy.loss')}</p>
      </>}
      <p>{t('privacy.processing')}</p>
      <DeleteData t={t} profileId={profileId} restart={restart}/>
    </DialogContent>
  </Dialog>
}
