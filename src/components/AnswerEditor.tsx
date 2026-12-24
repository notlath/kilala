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

export default function AnswerEditor({ t, guest, onSaved, question, className, children, defaultOpen = false }: AnswerEditorProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [saved, setSaved] = useState(false)
  return <Dialog open={open} onOpenChange={next => { setOpen(next); setSaved(false) }}>
    <DialogTrigger className={className}>{children}</DialogTrigger>
    <DialogBackdrop className="shade"/>
    {/* Saving moves to Insights and replaces the trigger, so focus goes to the updated guidance instead. */}
    <DialogContent className="sheet" finalFocus={saved ? 'main' : 'trigger'}>
      <DialogClose className="close" aria-label={t('answer.close')}><Icon name="close"/></DialogClose>
      <DialogTitle>{t(question.title)}</DialogTitle>
      {open && <AnswerForm t={t} subject={guest.partner} question={question} answer={guest.answers[question.id]}
        onCancel={() => setOpen(false)}
        onSaved={next => { setSaved(true); setOpen(false); onSaved(next) }}/>}
    </DialogContent>
  </Dialog>
}
