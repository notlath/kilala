import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { questions } from '../catalog'
import type { ScreenProps } from '../screens/ScreenProps'
import Icon from './Icon'
import { createLazyScreen } from './LazyScreen'

const AskItems = createLazyScreen(() => import('./AskItems'))

export default function AskList(screen: ScreenProps) {
  const { t, guest } = screen
  return <Dialog>
    <DialogTrigger className="edit">{t('ask.open', { count: questions.filter(({ id }) => guest.flags.includes(id)).length })}</DialogTrigger>
    <DialogBackdrop className="shade"/>
    <DialogContent className="sheet ask-list" initialFocus="content">
      <DialogTitle>{t('section.learn')}</DialogTitle>
      <DialogClose className="close" aria-label={t('ask.close')}><Icon name="close"/></DialogClose>
      <AskItems {...screen}/>
    </DialogContent>
  </Dialog>
}
