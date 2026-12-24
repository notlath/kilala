import { useState, type ReactNode } from 'react'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import type { Question } from '../catalog'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerForm from './AnswerForm'
import Icon from './Icon'

type AnswerEditorProps = ScreenProps & {
  question: Question
  className: string
  children: ReactNode
  defaultOpen?: boolean
}

export default function AnswerEditor({
  t, locale, guest, onSaved, onCleared, onShowInsights, question, className, children, defaultOpen = false,
}: AnswerEditorProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [changed, setChanged] = useState(false)
  return <Dialog open={open} onOpenChange={next => { setOpen(next); setChanged(false) }}>
    <DialogTrigger className={className}>{children}</DialogTrigger>
    <DialogBackdrop className="shade"/>
    {/* Saving or clearing can remove the trigger, so focus goes to the updated screen instead. */}
    <DialogContent className="sheet" finalFocus={changed ? 'main' : 'trigger'}>
      <DialogClose className="close" aria-label={t('answer.close')}><Icon name="close"/></DialogClose>
      <DialogTitle>{t(question.title)}</DialogTitle>
      {open && <AnswerForm t={t} locale={locale} subject={guest.partner} question={question} answer={guest.answers[question.id]}
        onCancel={() => setOpen(false)}
        onKeep={() => setOpen(false)}
        onCleared={() => { setChanged(true); setOpen(false); onCleared(question.id) }}
        onSaved={next => { setChanged(true); setOpen(false); onSaved(next); onShowInsights() }}/>}
    </DialogContent>
  </Dialog>
}
