import { useContext } from 'react'
import { Session } from '../session'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import Icon from '../components/Icon'
import LanguageControl, { type LanguageProps } from '../components/LanguageControl'

export default function Settings(language: LanguageProps) {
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
        <p>{t('settings.storage')}</p>
        <p>{t('welcome.visibility')}</p>
        <p>{t('welcome.loss')}</p>
      </>}
    </DialogContent>
  </Dialog>
}
