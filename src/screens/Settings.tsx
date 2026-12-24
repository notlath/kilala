import { useContext, useState } from 'react'
import { Session } from '../session'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import Icon from '../components/Icon'
import LanguageControl, { type LanguageProps } from '../components/LanguageControl'
import ProfileForm from '../components/ProfileForm'
import type { Profile } from '../store'

type SettingsProps = LanguageProps & { partner: Profile; onPartnerSaved: (partner: Profile) => void }

export default function Settings({ partner, onPartnerSaved, ...language }: SettingsProps) {
  const session = useContext(Session)
  const [open, setOpen] = useState(false)
  const { t } = language
  return <Dialog open={open} onOpenChange={next => setOpen(next)}>
    <DialogTrigger className="settings" aria-label={t('settings.title')}><Icon name="settings"/></DialogTrigger>
    <DialogBackdrop className="shade"/>
    <DialogContent className="sheet compact">
      <DialogTitle>{t('settings.title')}</DialogTitle>
      <DialogClose className="close" aria-label={t('settings.close')}><Icon name="close"/></DialogClose>
      <LanguageControl {...language}/>
      {open && <ProfileForm t={t} profile={partner} onKeep={() => setOpen(false)}
        onSaved={next => { setOpen(false); onPartnerSaved(next) }}/>}
      {session.temporary ? <p>{t('recovery.active')}</p> : <>
        <p>{t('settings.storage')}</p>
        <p>{t('welcome.visibility')}</p>
        <p>{t('welcome.loss')}</p>
      </>}
    </DialogContent>
  </Dialog>
}
