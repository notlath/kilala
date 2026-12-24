import { useEffect, useState } from 'react'
import Recovery, { StorageNotice } from './components/Recovery'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import Icon from './components/Icon'
import { Session, useGuestSession, useWorkspaceReset } from './session'
import Discover from './screens/Discover'
import Insights from './screens/Insights'
import Settings from './screens/Settings'
import Today from './screens/Today'
import Welcome from './screens/Welcome'
import type { Answer } from './store'
import './App.css'

const destinations = ['today', 'discover', 'insights'] as const

export default function App() {
  const { reset, restart } = useWorkspaceReset()
  return <Workspace key={reset.key} message={reset.message} restart={restart}/>
}

function Workspace({ message, restart }: { message: string; restart: (message: string) => void }) {
  const { status, guest, setGuest, language, session, retry } = useGuestSession()
  const { t } = language
  const [onboarded, setOnboarded] = useState(false)
  const [tab, setTab] = useState<(typeof destinations)[number]>('today')
  const [announcement, setAnnouncement] = useState(message)
  const [saves, setSaves] = useState(0)
  useEffect(() => {
    document.documentElement.hidden = false
    if (message && status !== 'loading') document.querySelector('main')?.focus()
  }, [message, status])
  const brand = <div className="brand"><img alt="" src="/mark.svg" width="32" height="32"/>Kilala</div>

  if (status !== 'ready' || !guest) return <Session value={session}>
    <header><div className="wrap bar">{brand}</div></header>
    <main className="wrap" tabIndex={-1}>
      <p className="saved" role="status">{status !== 'loading' && announcement}</p>
      <StorageNotice t={t}/>
      {status === 'loading' && <p>{t('shell.loading')}</p>}
      {status === 'failed' && <>
        <p role="alert" className="failure">{t('shell.loadFailed')}</p>
        <Recovery t={t} retry={retry} loading/>
      </>}
      {status === 'ready' && <Welcome {...language} onCreated={created => {
        setAnnouncement('')
        setGuest(created)
        setOnboarded(true)
      }}/>}
    </main>
  </Session>

  const screen = {
    t,
    guest,
    onSaved: (answer: Answer) => {
      setAnnouncement('')
      setGuest({ ...guest, answers: { ...guest.answers, [answer.questionId]: answer } })
      setOnboarded(false)
      setTab('insights')
      setSaves(count => count + 1)
    },
  }
  return <Session value={session}><Tabs value={tab} onValueChange={value => {
    if (!value) return
    setTab(value)
    setOnboarded(false)
    setAnnouncement('')
    setSaves(0)
  }}>
    <header><div className="wrap bar">
      {brand}
      <TabsList aria-label={t('nav.label')}>
        {destinations.map(name => <TabsTab key={name} value={name}><Icon name={name}/>{t(`nav.${name}`)}</TabsTab>)}
      </TabsList>
      <Settings {...language} profileId={guest.partner.id} restart={restart}/>
    </div></header>
    <main className="wrap" tabIndex={-1}>
      <StorageNotice t={t}/>
      <p role="status" className="saved">
        {announcement}
        {session.temporary ? t('recovery.active') : saves > 0 && <span key={saves}>{t('answer.saved')}</span>}
      </p>
      <TabsPanel value="today"><Today {...screen} editorOpen={onboarded}/></TabsPanel>
      <TabsPanel value="discover"><Discover {...screen}/></TabsPanel>
      <TabsPanel value="insights"><Insights {...screen}/></TabsPanel>
    </main>
  </Tabs></Session>
}
