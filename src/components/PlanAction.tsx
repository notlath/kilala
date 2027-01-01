import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { findQuestion } from '../catalog'
import { createTranslator } from '../i18n'
import { aiPlan } from '../i18n/aiPlan'
import { plan } from '../i18n/plan'
import { checkedPlan, planText } from '../plans/check'
import { Session } from '../session'
import { databaseEvents } from '../store/database'
import { answerVersions, deletePlan, savePlan } from '../store/plans'
import type { Guest, SavedPlan } from '../store/records'
import { partnerWords, planRequest, type PlanRequest } from '../plans/request'
import { parts } from '../catalog/compare'
import type { Recommendation } from '../recommend'
import type { ScreenProps } from '../screens/ScreenProps'
import './PlanAction.css'

export default function PlanAction({ screen, item }: { screen: ScreenProps; item: Recommendation }) {
  const { guest, locale } = screen
  const details = planRequest(item, guest, locale)
  if (!details) return null
  const exclusions = (['habit.boundaries', 'comm.uncomfortable', 'food.dislikes', 'food.restrictions'] as const)
    .flatMap(id => guest.answers[id] ? parts(guest.answers[id].value).written : [])
  const saved = guest.plans?.find(row => row.ideaId === item.id)
  // What savePlan checks again. A plan made under another version must not be shown or saved.
  const version = JSON.stringify([guest.partner.nickname, guest.aiToken, guest.deletedPlans?.[item.id], answerVersions(guest), saved?.id])
  return <Review guest={guest} ideaId={item.id} saved={saved} version={version}
    key={JSON.stringify([details, exclusions, version])} details={details} exclusions={exclusions}/>
}

function watchConnection(change: () => void) {
  window.addEventListener('online', change)
  window.addEventListener('offline', change)
  return () => {
    window.removeEventListener('online', change)
    window.removeEventListener('offline', change)
  }
}

type Status = 'pending' | 'failed' | 'timeout' | 'cancelled' | 'offline' | 'off' | 'limit' | 'deleteFailed' | 'saveFailed' | 'saving'

function Review({ details, exclusions, guest, ideaId, saved, version }: {
  details: PlanRequest; exclusions: string[]; guest: Guest; ideaId: string; saved?: SavedPlan; version: string
}) {
  const session = useContext(Session)
  const online = useSyncExternalStore(watchConnection, () => navigator.onLine)
  const { language, idea, answers } = details
  const copy = aiPlan[language]
  const t = createTranslator(language, { nickname: partnerWords[language], pronouns: null })
  const labels = plan[language]
  const budget = labels[`plan.budget.${idea.budget}`]
  const [open, setOpen] = useState(false)
  const [excluded, setExcluded] = useState<string[]>([])
  const [result, setResult] = useState<Status | null>(null)
  const unsaved = session.unsaved.find(entry => entry.row.ideaId === ideaId && entry.version === version)?.row
  const setUnsaved = (row?: SavedPlan) => session.setUnsaved(entries => [
    ...entries.filter(entry => entry.row.ideaId !== ideaId), ...(row ? [{ row, version }] : []),
  ])
  const status = result ?? (unsaved ? 'saveFailed' : null)
  const shown = (unsaved ?? saved)?.plan
  const lang = (unsaved ?? saved)?.language
  const pending = useRef<AbortController | null>(null)
  const cancel = () => {
    if (!pending.current) return
    pending.current.abort()
    pending.current = null
    setResult('cancelled')
  }
  useEffect(() => {
    databaseEvents.addEventListener('erasing', cancel)
    return () => {
      databaseEvents.removeEventListener('erasing', cancel)
      pending.current?.abort()
    }
  }, [])

  async function persist(row: SavedPlan, controller = new AbortController()) {
    pending.current = controller
    setResult('saving')
    try {
      if (!session.temporary && (await savePlan(guest, row, controller.signal)).status === 'stale') {
        setUnsaved(undefined)
        session.updatePlans(current => current)
        return setResult('cancelled')
      }
      session.updatePlans(current => ({ ...current, plans: [...(current.plans ?? []).filter(plan => plan.ideaId !== ideaId), row] }))
      setUnsaved(undefined)
      setResult(null)
    } catch {
      if (controller.signal.aborted) return
      setUnsaved(row)
      setResult('saveFailed')
    } finally {
      if (pending.current === controller) pending.current = null
    }
  }

  async function remove() {
    if (!saved) return
    try {
      if (!session.temporary) await deletePlan(saved)
      session.updatePlans(current => ({ ...current, plans: current.plans?.filter(row => row.id !== saved.id) }))
    } catch {
      setResult('deleteFailed')
    }
  }

  async function send() {
    if (!open || pending.current) return
    setOpen(false)
    const approved = { ...details, answers: answers.map(({ questionId, entries }) => ({
      questionId, entries: entries.filter((_, index) => !excluded.includes(questionId + index)),
    })).filter(answer => answer.entries.length) }
    const controller = new AbortController()
    pending.current = controller
    setResult('pending')
    const deadline = Date.now() + 15_000
    const timeout = setTimeout(() => {
      if (controller.signal.aborted) return
      controller.abort()
      pending.current = null
      setResult('timeout')
    }, 15_000)
    try {
      const response = await fetch('/api/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(approved),
        signal: controller.signal, mode: 'same-origin', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
      })
      const body = await response.json()
      if (controller.signal.aborted) return
      if (Date.now() >= deadline) return setResult('timeout')
      if (!response.ok) {
        const error = body?.error
        return setResult(error === 'off' || error === 'limit' || error === 'timeout' ? error : 'failed')
      }
      const checked = checkedPlan(body?.plan, approved)
      if (!checked || exclusions.some(word => planText(checked).toLowerCase().includes(word.toLowerCase()))) {
        return setResult('failed')
      }
      if (typeof body.model !== 'string' || !body.model.trim() || !Number.isSafeInteger(body.promptVersion)
        || body.promptVersion < 1) return setResult('failed')
      clearTimeout(timeout)
      const row: SavedPlan = {
        ideaId, profileId: guest.partner.id, id: crypto.randomUUID(), language, plan: checked,
        model: body.model, promptVersion: body.promptVersion,
        revisions: Object.fromEntries(approved.answers.map(({ questionId }) => [questionId, guest.answers[questionId]!.revision])),
      }
      await persist(row, controller)
    } catch {
      if (!controller.signal.aborted) setResult(navigator.onLine ? 'failed' : 'offline')
    } finally {
      clearTimeout(timeout)
      if (pending.current === controller) pending.current = null
    }
  }

  return <div className="ai-plan">
    {session.aiPlans && <Dialog open={open} onOpenChange={next => { setOpen(next); setExcluded([]) }}>
      <DialogTrigger className="edit" aria-label={copy.action + " · " + idea.title} disabled={result === 'pending' || result === 'saving' || !!unsaved}>{copy.action}</DialogTrigger>
      <DialogBackdrop className="shade"/>
      <DialogContent className="sheet compact" initialFocus="content">
        <DialogTitle>{copy.review}</DialogTitle>
        <p>{copy.disclosure}</p>
        <p>{copy.caution}</p>
        <p><strong>{idea.title}</strong><br/>{idea.body}</p>
        <p>{budget} · {labels[`plan.time.${idea.time}`]} · {copy[idea.setting]} · {language === 'en' ? 'English' : 'Taglish'}</p>
        {answers.map(({ questionId, entries }) => <div className="answer-choices" key={questionId}>
          <strong>{t(findQuestion(questionId).title)}</strong>
          <small>{questionId}</small>
          {entries.map((entry, index) => {
            const id = questionId + index
            return <label key={id}>
              <Checkbox checked={!excluded.includes(id)} onCheckedChange={next =>
                setExcluded(previous => next ? previous.filter(key => key !== id) : [...previous, id])}>
                <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
              </Checkbox>
              <span>{entry}</span>
            </label>
          })}
        </div>)}
        <div className="plan-actions">
          <DialogClose className="primary">{copy.keep}</DialogClose>
          <Button className="primary" data-agent-confirm={copy.disclosure} onClick={send}>{copy.send}</Button>
        </div>
      </DialogContent>
    </Dialog>}
    <p role="status">{status && copy[status]} {shown && copy.ready}</p>
    {result === 'pending' && <Button className="edit" onClick={cancel}>{copy.cancel}</Button>}
    {shown && !online && result !== 'offline' && <p>{copy.offline}</p>}
    {shown && session.temporary && <p>{copy.temporary}</p>}
    {unsaved && <Button className="edit" disabled={result === 'saving'} onClick={() => persist(unsaved)}>
      {copy.retry}
    </Button>}
    {shown && <>
      <p><strong>{labels['plan.budget']}</strong> · {budget}</p>
      <p lang={lang}>{shown.introduction}</p>
      <ol lang={lang}>{shown.steps.map(step => <li key={step.text}>{step.minutes} min · {step.text}</li>)}</ol>
      <h4>{copy.prepare}</h4>
      <ul lang={lang}>{shown.prepare.map(text => <li key={text}>{text}</li>)}</ul>
      <h4>{copy.touch}</h4><p lang={lang}>{shown.personalTouch}</p>
      <h4>{copy.backup}</h4><p lang={lang}>{shown.backup}</p>
      {!unsaved && <Button className="edit failure" aria-label={copy.remove + ' · ' + idea.title}
        data-agent-confirm={copy.remove} onClick={remove}>{copy.remove}</Button>}
    </>}
  </div>
}
