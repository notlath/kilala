import { useEffect, useRef, useState } from 'react'
import AskControl from './components/AskControl'
import Recovery, { StorageNotice } from './components/Recovery'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import Icon from './components/Icon'
import { findQuestion, type QuestionId, type Role } from './catalog'
import { needsAsking } from './catalog/validate'
import type { DiscoverView } from './screens/ScreenProps'
import { createTranslator, type Locale, type MessageKey } from './i18n'
import { Session, useGuestSession, useWorkspaceReset } from './session'
import { createLazyScreen } from './components/LazyScreen'
import Settings from './screens/Settings'
import Today from './screens/Today'
import Welcome from './screens/Welcome'
import { saveResume, selfProfile, type Answer, type Guest, type PlanFilters } from './store'
import './App.css'

const Discover = createLazyScreen(() => import('./screens/Discover'))
const Insights = createLazyScreen(() => import('./screens/Insights'))
const RemovedPlans = createLazyScreen(() => import('./components/RemovedPlans'))
const destinations = ['today', 'discover', 'insights'] as const

export default function App() {
  const { reset, restart } = useWorkspaceReset()
  return <Workspace key={reset.key} message={reset.message} messageLocale={reset.locale} restart={restart}/>
}

function Workspace({
  message,
  messageLocale,
  restart,
}: {
  message: MessageKey | null
  messageLocale: Locale | null
  restart: (message: MessageKey | null, locale?: Locale | null) => void
}) {
  const { status, guest, setGuest, resume, setResume, language, session, retry } = useGuestSession()
  const { t } = language
  const [onboarded, setOnboarded] = useState(false)
  const [tab, setTab] = useState<(typeof destinations)[number]>('today')
  const [discovering, setDiscovering] = useState<DiscoverView>('partner')
  const [notice, setNotice] = useState<{ id: number; message: MessageKey; saved?: QuestionId } | null>(null)
  const [announcement, setAnnouncement] = useState<{ key: MessageKey; locale: Locale | null } | null>(
    message ? { key: message, locale: messageLocale } : null,
  )
  const announcementText = announcement
    ? (announcement.locale ? createTranslator(announcement.locale)(announcement.key) : t(announcement.key))
    : ''
  const welcomeLanguage = {
    ...language,
    onLocaleChange: (next: Locale) => {
      // Once the guest picks a language on Welcome, translate the post-delete notice into that language too.
      setAnnouncement(current => current && { key: current.key, locale: null })
      return language.onLocaleChange(next)
    },
  }
  const main = useRef<HTMLElement>(null)
  // A change can remove the suggestion that held the open editor, which leaves focus nowhere.
  useEffect(() => { if (notice && document.activeElement === document.body) main.current?.focus() }, [notice])
  useEffect(() => {
    document.documentElement.hidden = false
    if (message && status !== 'loading') main.current?.focus()
  }, [message, status])
  const brand = <div className="brand"><img alt="" src="/mark.svg" width="32" height="32"/>Kilala</div>

  if (status !== 'ready' || !guest) return <Session value={session}>
    <header><div className="wrap bar">{brand}</div></header>
    <main className="wrap" tabIndex={-1} ref={main}>
      <p className="saved" role="status">{status !== 'loading' && announcementText}</p>
      <StorageNotice t={t}/>
      {status === 'loading' && <p>{t('shell.loading')}</p>}
      {status === 'failed' && <>
        <p role="alert" className="failure">{t('shell.loadFailed')}</p>
        <Recovery t={t} retry={retry} loading/>
      </>}
      {status === 'ready' && <Welcome {...welcomeLanguage} onCreated={created => {
        setAnnouncement(null)
        setGuest(created)
        setOnboarded(true)
      }}/>}
    </main>
  </Session>

  const announce = (message: MessageKey, saved?: QuestionId) => {
    setAnnouncement(null)
    setNotice(current => ({ id: (current?.id ?? 0) + 1, message, saved }))
  }
  const settleTemporaryPlans = async (before: Guest) => {
    const { settlePlans } = await import('./plans/settle')
    setGuest(current => current && settlePlans(before, current))
  }
  const screenFor = (role: Role) => {
    const owned = role === 'self' ? 'self' : 'answers'
    const show = (questionId: QuestionId, answer: Answer | null) => {
      setGuest(current => {
        if (!current) return current
        const others = Object.fromEntries(Object.entries(current[owned]).filter(([id]) => id !== questionId))
        return { ...current, [owned]: answer ? { ...others, [questionId]: answer } : others }
      })
      // Otherwise storage settles the plans with the answer, and closing the form reads both again.
      if (session.temporary && role === 'partner' && guest.plans?.length) settleTemporaryPlans(guest)
    }
    return {
      t,
      locale: language.locale,
      guest,
      subject: role === 'self' ? selfProfile(guest.partner.id) : guest.partner,
      answers: guest[owned],
      onSaved: (answer: Answer) => {
        show(answer.questionId, answer)
        // Only a partner answer can settle a question on the ask-list.
        announce('answer.saved', role === 'partner' ? answer.questionId : undefined)
      },
      onCleared: (questionId: QuestionId) => {
        show(questionId, null)
        announce('answer.cleared')
      },
      onFlagged: (questionId: QuestionId, flagged: boolean) => {
        setGuest(current => {
          if (!current) return current
          const others = current.flags.filter(id => id !== questionId)
          return { ...current, flags: flagged ? [...others, questionId] : others }
        })
        announce(flagged ? 'ask.added' : 'ask.removed')
      },
      onKept: show,
      onFiltered: (filters: PlanFilters) => setGuest(current => current && { ...current, filters }),
      onShowInsights: () => {
        // A self-report never changes Insights.
        if (role === 'self') return
        setOnboarded(false)
        setTab('insights')
      },
    }
  }
  const screen = screenFor('partner')
  const saved = notice?.saved && findQuestion(notice.saved)
  const answer = saved && guest.answers[saved.id]
  const role = discovering === 'self' ? 'self' : 'partner'
  return <Session value={session}><Tabs value={tab} onValueChange={value => {
    if (!value) return
    setTab(value)
    setOnboarded(false)
    setAnnouncement(null)
    setNotice(null)
  }}>
    <header><div className="wrap bar">
      {brand}
      <TabsList aria-label={t('nav.label')}>
        {destinations.map(name => <TabsTab key={name} value={name}><Icon name={name}/>{t(`nav.${name}`)}</TabsTab>)}
      </TabsList>
      <Settings {...language} partner={guest.partner} restart={restart} onPartnerSaved={partner => {
        setGuest(current => current && { ...current, partner })
        announce('answer.saved')
      }}/>
    </div></header>
    <main className="wrap" tabIndex={-1} ref={main}>
      <StorageNotice t={t}/>
      <p role="status" className="saved">
        {announcementText}
        {session.temporary ? t('recovery.active') : notice && <span key={notice.id}>{t(notice.message)}</span>}
      </p>
      {Object.keys(guest.removedPlans ?? {}).length > 0 && <div role="status"><RemovedPlans {...screen}/></div>}
      {answer && guest.flags.includes(saved.id) && !needsAsking(saved, answer.source) && <AskControl {...screen} question={saved} remove/>}
      <TabsPanel value="today"><Today {...screen} editorOpen={onboarded} resume={resume.partner}/></TabsPanel>
      <TabsPanel value="discover"><Discover {...screenFor(role)} self={screenFor('self')} view={discovering} onView={view => {
        setDiscovering(view)
        setNotice(null)
      }}
        resume={discovering === 'us' ? null : resume[role]} onResume={next => {
        setResume({ ...resume, [role]: next })
        setAnnouncement(null)
        setNotice(null)
        // Losing the position is harmless: the section still opens at its first unanswered question.
        if (!session.temporary) saveResume(next, guest.partner.id, role)
      }}/></TabsPanel>
      <TabsPanel value="insights"><Insights {...screen}/></TabsPanel>
    </main>
  </Tabs></Session>
}
