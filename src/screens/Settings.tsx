import { useContext, useState } from 'react'
import { Session } from '../session'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { createLazyScreen } from '../components/LazyScreen'
import DeleteData, { type DeleteProps } from '../components/DeleteData'
import Icon from '../components/Icon'
import LanguageControl, { type LanguageProps } from '../components/LanguageControl'
import ProfileForm from '../components/ProfileForm'
import type { Profile } from '../store'

const PlanSetting = createLazyScreen<LanguageProps>(() => import('../components/PlanSetting'))

type SettingsProps = LanguageProps & Pick<DeleteProps, 'restart'> & {
  partner: Profile
  onPartnerSaved: (partner: Profile) => void
}

export default function Settings({ partner, onPartnerSaved, restart, ...language }: SettingsProps) {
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
        <p>{t('privacy.scope')}</p>
        <p>{t('privacy.loss')}</p>
      </>}
      <p>{t('privacy.processing')}</p>
      {open && <PlanSetting {...language}/>}
      <DeleteData t={t} locale={language.locale} profileId={partner.id} restart={restart}/>
    </DialogContent>
  </Dialog>
}
