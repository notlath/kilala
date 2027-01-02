import { useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { findQuestion } from '../catalog'
import { createTranslator } from '../i18n'
import { aiPlan } from '../i18n/aiPlan'
import { formatTime } from '../i18n/format'
import { plan } from '../i18n/plan'
import { planHeaders } from '../plans/allowance'
import { checkedPlanOnDevice, planExclusions } from '../plans/device'
import { isOutdated, withoutReason } from '../plans/settle'
import { Session } from '../session'
import { databaseEvents } from '../store/database'
import { answerVersions, currentRequest, deletePlan, savePlan } from '../store/plans'
import type { Guest, SavedPlan } from '../store/records'
import { partnerWords, planRequest, type PlanRequest } from '../plans/request'
import type { Recommendation } from '../recommend'
import type { ScreenProps } from '../screens/ScreenProps'
import './PlanAction.css'

export default function PlanAction({ screen, item }: { screen: ScreenProps; item: Recommendation }) {
  const { guest, locale } = screen
  const details = planRequest(item, guest, locale)
  if (!details) return null
  const exclusions = planExclusions(guest.answers)
  const saved = guest.plans?.find(row => row.ideaId === item.id)
  // What savePlan checks again. A plan made under another version must not be shown or saved.
  const source = JSON.stringify([guest.partner.nickname, guest.aiToken, guest.deletedPlans?.[item.id], answerVersions(guest)])
  return <Review guest={guest} ideaId={item.id} saved={saved} version={JSON.stringify([source, saved?.id])}
    reviewed={JSON.stringify([details, exclusions, source])} details={details} exclusions={exclusions}/>
}

function watchConnection(change: () => void) {
  window.addEventListener('online', change)
  window.addEventListener('offline', change)
  return () => {
    window.removeEventListener('online', change)
    window.removeEventListener('offline', change)
  }
}

type Status = 'pending' | 'failed' | 'timeout' | 'cancelled' | 'offline' | 'off' | 'limit' | 'guest' | 'rapid' | 'rejected' | 'refundFailed' | 'deleteFailed' | 'saveFailed' | 'saving'

function Review({ details, exclusions, guest, ideaId, saved, version, reviewed }: {
  details: PlanRequest; exclusions: ReturnType<typeof planExclusions>; guest: Guest; ideaId: string; saved?: SavedPlan; version: string; reviewed: string
}) {
  const session = useContext(Session)
  const online = useSyncExternalStore(watchConnection, () => navigator.onLine)
  const { language, idea, answers } = details
  const copy = aiPlan[language]
  const t = createTranslator(language, { nickname: partnerWords[language], pronouns: null }, aiPlan)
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
  const outdated = !unsaved && !!saved && isOutdated(saved, guest.answers)
  const otherLanguage = !!lang && lang !== language
  const action = outdated || otherLanguage ? copy.renew : copy.action
  const inPlanLanguage = createTranslator(lang ?? language, undefined, aiPlan)
  const [reset, setReset] = useState('')
  const pending = useRef<AbortController | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const cancel = () => {
    if (!pending.current) return
    pending.current.abort()
    pending.current = null
    setResult('cancelled')
  }
  // An approval covers only what was on screen. Reset in place, because remounting would replace the live region and drop focus.
  const [approvable, setApprovable] = useState(reviewed)
  if (approvable !== reviewed) {
    setApprovable(reviewed)
    setOpen(false)
    setExcluded([])
    setResult(result === 'pending' || result === 'saving' || result === 'cancelled' ? 'cancelled' : null)
  }
  useLayoutEffect(() => () => {
    pending.current?.abort()
    pending.current = null
  }, [reviewed])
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
      session.updatePlans(current => ({ ...current, plans: [...(current.plans ?? []).filter(plan => plan.ideaId !== ideaId), row],
        removedPlans: withoutReason(current.removedPlans, ideaId) }))
      setUnsaved(undefined)
      setResult(null)
      return true
    } catch {
      if (controller.signal.aborted) return
      setUnsaved(row)
      setResult(null)
    } finally {
      if (pending.current === controller) pending.current = null
    }
  }

  async function remove() {
    if (!saved) return
    try {
      if (!session.temporary) await deletePlan(saved)
      session.updatePlans(current => ({ ...current, plans: current.plans?.filter(row => row.id !== saved.id) }))
      trigger.current?.focus()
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
      const headers = await planHeaders(guest.partner.id, session.temporary ? session.temporaryAllowance : null)
      // Another tab may have changed the saved data without telling this one. A temporary session has only its own, which cancels above.
      if (!session.temporary && JSON.stringify(await currentRequest(guest, ideaId, language)) !== JSON.stringify(details)) {
        if (controller.signal.aborted) return
        session.updatePlans(current => current)
        return setResult('cancelled')
      }
      if (controller.signal.aborted) return
      const options: RequestInit = {
        method: 'POST',
        signal: controller.signal, mode: 'same-origin', credentials: 'omit', redirect: 'error', cache: 'no-store',
        // Not 'no-referrer': Firefox then sends "Origin: null", which the Worker refuses.
        referrerPolicy: 'strict-origin',
      }
      const response = await fetch('/api/plan', { ...options, headers, body: JSON.stringify(approved) })
      const body = await response.json()
      if (controller.signal.aborted) return
      if (Date.now() >= deadline) return setResult('timeout')
      if (!response.ok) {
        const error = body?.error
        if (error === 'guest' || error === 'limit') {
          const midnight = new Date()
          midnight.setUTCHours(24, 0, 0, 0)
          setReset(formatTime(language, midnight.getTime()))
          return setResult(error)
        }
        return setResult(['off', 'rapid', 'rejected', 'timeout'].includes(error) ? error : 'failed')
      }
      const checked = checkedPlanOnDevice(body?.plan, approved, exclusions)
      if (!checked || typeof body.model !== 'string' || !body.model.trim() || !Number.isSafeInteger(body.promptVersion)
        || body.promptVersion < 1) {
        if (response.headers.get('x-plan-request') === headers['x-plan-request']) {
          // Cancelling or timing out here must not cost the guest a plan. This sends only the random IDs.
          const refund = await fetch('/api/plan', { ...options, signal: null, keepalive: true, headers: { ...headers, 'x-plan-refund': '1' } })
            .catch(() => null)
          if (controller.signal.aborted) return
          if (!refund?.ok) return setResult('refundFailed')
        }
        return setResult('rejected')
      }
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
      <DialogTrigger ref={trigger} focusableWhenDisabled className="edit" aria-label={action + " · " + idea.title} disabled={result === 'pending' || result === 'saving' || !!unsaved}>{action}</DialogTrigger>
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
    <p role="status">{status && t(status, { time: reset })} {shown && (exclusions.privateTopics.length ? copy.privateReady : copy.ready)}</p>
    {result === 'pending' && <Button className="edit" onClick={() => { cancel(); trigger.current?.focus() }}>{copy.cancel}</Button>}
    {outdated && <p className="warning">{copy.outdated}</p>}
    {otherLanguage && <p>{copy.otherLanguage}</p>}
    {shown && !online && result !== 'offline' && <p>{copy.offline}</p>}
    {shown && session.temporary && <p>{copy.temporary}</p>}
    {unsaved && <Button className="edit" focusableWhenDisabled disabled={result === 'saving'}
      onClick={async () => { if (await persist(unsaved)) trigger.current?.focus() }}>
      {copy.retry}
    </Button>}
    {shown && <>
      <p><strong>{labels['plan.budget']}</strong> · {budget}</p>
      <p lang={lang}>{shown.introduction}</p>
      <ol lang={lang}>{shown.steps.map(step => <li key={step.text}>{inPlanLanguage('step', step)}</li>)}</ol>
      <h4>{copy.prepare}</h4>
      <ul lang={lang}>{shown.prepare.map(text => <li key={text}>{text}</li>)}</ul>
      <h4>{copy.touch}</h4><p lang={lang}>{shown.personalTouch}</p>
      <h4>{copy.backup}</h4><p lang={lang}>{shown.backup}</p>
      {!unsaved && <Button className="edit failure" aria-label={copy.remove + ' · ' + idea.title}
        data-agent-confirm={copy.remove} onClick={remove}>{copy.remove}</Button>}
    </>}
  </div>
}
