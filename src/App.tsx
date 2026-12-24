import { useEffect, useRef, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import Icon from './components/Icon'
import type { QuestionId } from './catalog'
import { createTranslator, type Locale, type MessageKey } from './i18n'
import Discover from './screens/Discover'
import Insights from './screens/Insights'
import Settings from './screens/Settings'
import Today from './screens/Today'
import Welcome from './screens/Welcome'
import { loadGuest, saveLocale, saveResume, type Answer, type Guest } from './store'
import './App.css'

const destinations = ['today', 'discover', 'insights'] as const

export default function App() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [locale, setLocale] = useState<Locale>('en')
  const [localeFailed, setLocaleFailed] = useState(false)
  const [guest, setGuest] = useState<Guest | null>(null)
  const [onboarded, setOnboarded] = useState(false)
  const [tab, setTab] = useState<(typeof destinations)[number]>('today')
  const [resume, setResume] = useState<QuestionId | null>(null)
  const [notice, setNotice] = useState<{ id: number; message: MessageKey } | null>(null)
  const main = useRef<HTMLElement>(null)
  const t = createTranslator(locale, guest?.partner)

  const load = () => loadGuest().then(result => {
    if (result.status === 'storage-failure') return setStatus('failed')
    setLocale(result.locale ?? 'en')
    setGuest(result.guest)
    setResume(result.resume)
    setStatus('ready')
  })
  useEffect(() => { load() }, [])
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  // A change can remove the suggestion that held the open editor, which leaves focus nowhere.
  useEffect(() => { if (notice && document.activeElement === document.body) main.current?.focus() }, [notice])

  const language = {
    t,
    locale,
    onLocaleChange: async (next: Locale) => {
      setLocale(next)
      setLocaleFailed((await saveLocale(next)).status !== 'committed')
    },
  }
  const brand = <div className="brand"><img alt="" src="/mark.svg" width="32" height="32"/>Kilala</div>
  const localeError = localeFailed && <p role="alert" className="failure">{t('shell.localeFailed')}</p>

  if (status !== 'ready' || !guest) return <>
    <header><div className="wrap bar">{brand}</div></header>
    <main className="wrap">
      {localeError}
      {status === 'loading' && <p>{t('shell.loading')}</p>}
      {status === 'failed' && <>
        <p role="alert" className="failure">{t('shell.loadFailed')}</p>
        <Button className="primary" onClick={load}>{t('shell.retry')}</Button>
      </>}
      {status === 'ready' && <Welcome {...language} onCreated={created => { setGuest(created); setOnboarded(true) }}/>}
    </main>
  </>

  const announce = (message: MessageKey) => setNotice(current => ({ id: (current?.id ?? 0) + 1, message }))
  const screen = {
    t,
    locale,
    guest,
    onSaved: (answer: Answer) => {
      setGuest(current => current && { ...current, answers: { ...current.answers, [answer.questionId]: answer } })
      announce('answer.saved')
    },
    onCleared: (questionId: QuestionId) => {
      setGuest(current => current && {
        ...current,
        answers: Object.fromEntries(Object.entries(current.answers).filter(([id]) => id !== questionId)),
      })
      announce('answer.cleared')
    },
    onShowInsights: () => {
      setOnboarded(false)
      setTab('insights')
    },
  }
  return <Tabs value={tab} onValueChange={value => {
    if (!value) return
    setTab(value)
    setOnboarded(false)
    setNotice(null)
  }}>
    <header><div className="wrap bar">
      {brand}
      <TabsList aria-label={t('nav.label')}>
        {destinations.map(name => <TabsTab key={name} value={name}><Icon name={name}/>{t(`nav.${name}`)}</TabsTab>)}
      </TabsList>
      <Settings {...language}/>
    </div></header>
    <main className="wrap" tabIndex={-1} ref={main}>
      {localeError}
      <p role="status" className="saved">{notice && <span key={notice.id}>{t(notice.message)}</span>}</p>
      <TabsPanel value="today"><Today {...screen} editorOpen={onboarded}/></TabsPanel>
      <TabsPanel value="discover"><Discover {...screen} resume={resume} onResume={next => {
        setResume(next)
        setNotice(null)
        // Losing the position is harmless: the section still opens at its first unanswered question.
        saveResume(next)
      }}/></TabsPanel>
      <TabsPanel value="insights"><Insights {...screen}/></TabsPanel>
    </main>
  </Tabs>
}
