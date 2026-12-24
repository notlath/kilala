import { useEffect, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import Icon from './components/Icon'
import { createTranslator, type Locale } from './i18n'
import Discover from './screens/Discover'
import Insights from './screens/Insights'
import Settings from './screens/Settings'
import Today from './screens/Today'
import Welcome from './screens/Welcome'
import { loadGuest, saveLocale, type Answer, type Guest } from './store'
import './App.css'

const destinations = ['today', 'discover', 'insights'] as const

export default function App() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [locale, setLocale] = useState<Locale>('en')
  const [localeFailed, setLocaleFailed] = useState(false)
  const [guest, setGuest] = useState<Guest | null>(null)
  const [onboarded, setOnboarded] = useState(false)
  const [tab, setTab] = useState<(typeof destinations)[number]>('today')
  const [saves, setSaves] = useState(0)
  const t = createTranslator(locale, guest?.partner)

  const load = () => loadGuest().then(result => {
    if (result.status === 'storage-failure') return setStatus('failed')
    setLocale(result.locale ?? 'en')
    setGuest(result.guest)
    setStatus('ready')
  })
  useEffect(() => { load() }, [])
  useEffect(() => { document.documentElement.lang = locale }, [locale])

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

  const screen = {
    t,
    guest,
    onSaved: (answer: Answer) => {
      setGuest({ ...guest, answers: { ...guest.answers, [answer.questionId]: answer } })
      setOnboarded(false)
      setTab('insights')
      setSaves(count => count + 1)
    },
  }
  return <Tabs value={tab} onValueChange={value => {
    if (!value) return
    setTab(value)
    setOnboarded(false)
    setSaves(0)
  }}>
    <header><div className="wrap bar">
      {brand}
      <TabsList aria-label={t('nav.label')}>
        {destinations.map(name => <TabsTab key={name} value={name}><Icon name={name}/>{t(`nav.${name}`)}</TabsTab>)}
      </TabsList>
      <Settings {...language}/>
    </div></header>
    <main className="wrap" tabIndex={-1}>
      {localeError}
      <p role="status" className="saved">{saves > 0 && <span key={saves}>{t('answer.saved')}</span>}</p>
      <TabsPanel value="today"><Today {...screen} editorOpen={onboarded}/></TabsPanel>
      <TabsPanel value="discover"><Discover {...screen}/></TabsPanel>
      <TabsPanel value="insights"><Insights {...screen}/></TabsPanel>
    </main>
  </Tabs>
}
