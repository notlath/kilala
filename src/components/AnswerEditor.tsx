import { useState, type ReactNode } from 'react'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import type { Question } from '../catalog'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerForm from './AnswerForm'
import AskControl from './AskControl'
import Icon from './Icon'

type AnswerEditorProps = ScreenProps & {
  question: Question
  title?: string
  ariaLabel?: string
  className: string
  children: ReactNode
  defaultOpen?: boolean
  // Returns to the ask-list instead of Insights. Flagging is left to the list, which could unmount this editor.
  stay?: boolean
  // The trigger stays on screen after a change, so focus can go back to it.
  returnFocus?: boolean
}

export default function AnswerEditor({
  t, locale, guest, subject, answers, onSaved, onCleared, onFlagged, onShowInsights, question: offered, title, ariaLabel, className, children,
  defaultOpen = false, stay = false, returnFocus = false,
}: AnswerEditorProps) {
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(defaultOpen)
  // Flagging can change which question Today offers. An open editor keeps its own, and the draft with it.
  const [opened, setOpened] = useState(offered)
  const question = open ? opened : offered
  const [changed, setChanged] = useState(false)
  return <Dialog open={open} onOpenChange={(next, details) => {
    if (!next && busy) return details.cancel()
    setOpened(offered)
    setOpen(next)
    setChanged(false)
  }}>
    <DialogTrigger className={className} aria-label={ariaLabel}>{children}</DialogTrigger>
    <DialogBackdrop className="shade"/>
    {/* Saving or clearing can remove the trigger, so focus goes to the updated screen instead. */}
    <DialogContent className="sheet" finalFocus={changed && !stay && !returnFocus ? 'main' : 'trigger'}>
      <DialogClose className="close" aria-label={t('answer.close')}><Icon name="close"/></DialogClose>
      <DialogTitle>{title ?? t(question.title)}</DialogTitle>
      {open && <AnswerForm onBusyChange={setBusy} t={t} locale={locale} subject={subject} question={question} answer={answers[question.id]}
        onCancel={() => setOpen(false)}
        onKeep={() => setOpen(false)}
        onCleared={() => { setChanged(true); setOpen(false); onCleared(question.id) }}
        onSaved={next => { setChanged(true); setOpen(false); onSaved(next); if (!stay) onShowInsights() }}
        ask={!stay && <AskControl t={t} guest={guest} subject={subject} onFlagged={onFlagged} question={question}/>}/>}
    </DialogContent>
  </Dialog>
}
