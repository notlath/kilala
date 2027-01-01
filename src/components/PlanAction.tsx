import { useContext, useEffect, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { Session } from '../session'
import { planHeaders } from '../plans/allowance'
import { findQuestion } from '../catalog'
import { createTranslator } from '../i18n'
import { aiPlan } from '../i18n/aiPlan'
import { formatTime } from '../i18n/format'
import { plan } from '../i18n/plan'
import { checkedPlan, planText } from '../plans/check'
import type { AiPlan } from '../plans/plan'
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
  return <Review key={JSON.stringify([details, exclusions])} profileId={guest.partner.id} details={details} exclusions={exclusions}/>
}

type Status = 'pending' | 'failed' | 'timeout' | 'cancelled' | 'offline' | 'off' | 'limit' | 'guest' | 'rapid' | 'rejected' | 'refundFailed'

function Review({ profileId, details, exclusions }: { profileId: string; details: PlanRequest; exclusions: string[] }) {
  const { temporary, temporaryAllowance } = useContext(Session)
  const { language, idea, answers } = details
  const copy = aiPlan[language]
  const t = createTranslator(language, { nickname: partnerWords[language], pronouns: null })
  const labels = plan[language]
  const budget = labels[`plan.budget.${idea.budget}`]
  const [open, setOpen] = useState(false)
  const [excluded, setExcluded] = useState<string[]>([])
  const [result, setResult] = useState<AiPlan | Status | null>(null)
  const [reset, setReset] = useState('')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])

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
      const headers = await planHeaders(profileId, temporary ? temporaryAllowance : null)
      if (controller.signal.aborted) return
      const options: RequestInit = {
        method: 'POST',
        signal: controller.signal, mode: 'same-origin', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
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
      const checked = checkedPlan(body?.plan, approved)
      if (!checked || exclusions.some(word => planText(checked).toLowerCase().includes(word.toLowerCase()))) {
        if (response.headers.get('x-plan-request') === headers['x-plan-request']) {
          // Cancelling or timing out here must not cost the guest a plan. This sends only the random IDs.
          const refund = await fetch('/api/plan', { ...options, signal: null, keepalive: true, headers: { ...headers, 'x-plan-refund': '1' } })
            .catch(() => null)
          if (controller.signal.aborted) return
          if (!refund?.ok) return setResult('refundFailed')
        }
        return setResult('rejected')
      }
      setResult(checked)
    } catch {
      if (!controller.signal.aborted) setResult(navigator.onLine ? 'failed' : 'offline')
    } finally {
      clearTimeout(timeout)
      if (pending.current === controller) pending.current = null
    }
  }

  return <div className="ai-plan">
    <Dialog open={open} onOpenChange={next => { setOpen(next); setExcluded([]) }}>
      <DialogTrigger className="edit" aria-label={copy.action + " · " + idea.title} disabled={result === 'pending'}>{copy.action}</DialogTrigger>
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
    </Dialog>
    <p role="status">{result && (typeof result === 'string' ? copy[result] : copy.ready)}
      {(result === 'guest' || result === 'limit') && ' ' + reset}
    </p>
    {result === 'pending' && <Button className="edit" onClick={() => {
      pending.current?.abort()
      pending.current = null
      setResult('cancelled')
    }}>{copy.cancel}</Button>}
    {result && typeof result !== 'string' && <>
      <p><strong>{labels['plan.budget']}</strong> · {budget}</p>
      <p>{result.introduction}</p>
      <ol>{result.steps.map(step => <li key={step.text}>{step.minutes} min · {step.text}</li>)}</ol>
      <h4>{copy.prepare}</h4>
      <ul>{result.prepare.map(text => <li key={text}>{text}</li>)}</ul>
      <h4>{copy.touch}</h4><p>{result.personalTouch}</p>
      <h4>{copy.backup}</h4><p>{result.backup}</p>
    </>}
  </div>
}
