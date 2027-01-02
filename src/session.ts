import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { QuestionId, Role } from './catalog'
import { createTranslator, type Locale, type MessageKey } from './i18n'
import { loadGuest, saveLocale, setPlanAccess, workspaceExists, type Guest } from './store'
import { changes, databaseEvents } from './store/database'
import type { AllowanceSetting, SavedPlan } from './store/records'

type Notice = 'blocked' | 'changed' | 'newer' | null
// A checked plan that storage refused. Held here so it outlives the card until the guest retries.
type UnsavedPlan = { row: SavedPlan; version: string }
export const Session = createContext({
  temporaryAllowance: { current: null as AllowanceSetting['value'] | null },
  aiPlans: false,
  setAiPlans: async (_enabled: boolean) => {},
  aiFailed: false,
  updatePlans: (_change: (guest: Guest) => Guest) => {},
  unsaved: [] as UnsavedPlan[],
  setUnsaved: (_change: (entries: UnsavedPlan[]) => UnsavedPlan[]) => {},
  temporary: false,
  start: () => {},
  setDrafts: (_change: (open: number) => number) => {},
  notice: null as Notice,
  localeFailed: false,
})

// A refresh can replace the recommendation that owns the editor. Defer it until dismissal.
export function useDraftSession() {
  const session = useContext(Session)
  const setDrafts = session.setDrafts
  useEffect(() => {
    setDrafts(open => open + 1)
    return () => setDrafts(open => open - 1)
  }, [setDrafts])
  return session
}

export function useGuestSession() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [locale, setLocale] = useState<Locale>('en')
  const [localeFailed, setLocaleFailed] = useState(false)
  const [guest, setGuest] = useState<Guest | null>(null)
  // Undefined until storage has been read once. Later refreshes keep this tab's own place.
  const [resume, setResume] = useState<Record<Role, QuestionId | null>>()
  const t = createTranslator(locale, guest?.partner)

  const [temporary, setTemporary] = useState(false)
  const start = () => {
    setTemporary(true)
    setLocaleFailed(false)
    setStatus('ready')
  }
  const [notice, setNotice] = useState<Notice>(null)
  useEffect(() => {
    const blocked = () => setNotice('blocked')
    const changed = () => setNotice('changed')
    const settled = () => setNotice(previous => previous === 'blocked' ? null : previous)
    databaseEvents.addEventListener('blocked', blocked)
    databaseEvents.addEventListener('versionchange', changed)
    databaseEvents.addEventListener('settled', settled)
    return () => {
      databaseEvents.removeEventListener('blocked', blocked)
      databaseEvents.removeEventListener('versionchange', changed)
      databaseEvents.removeEventListener('settled', settled)
    }
  }, [])
  const profileId = guest?.partner.id
  useEffect(() => {
    if (!profileId || temporary) return
    const controller = new AbortController()
    const checkWorkspace = async () => {
      if (document.visibilityState !== 'visible') return
      const exists = await workspaceExists(profileId)
      if (!controller.signal.aborted && exists === false) {
        databaseEvents.dispatchEvent(new Event('invalidated'))
      }
    }
    document.addEventListener('visibilitychange', checkWorkspace, { signal: controller.signal })
    return () => controller.abort()
  }, [profileId, temporary])

  // Settings can open over a section draft, so closing one form must not count as closing both.
  const [drafts, setDrafts] = useState(0)
  const editing = drafts > 0
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const changed = (event: MessageEvent) => {
      if (event.data?.type === 'committed') setRefresh(count => count + 1)
    }
    changes?.addEventListener('message', changed)
    return () => changes?.removeEventListener('message', changed)
  }, [])
  useEffect(() => {
    if (editing || temporary) return
    const controller = new AbortController()
    loadGuest().then(result => {
      if (controller.signal.aborted) return
      if (result.status === 'storage-failure') {
        if (result.error instanceof DOMException && result.error.name === 'VersionError') setNotice('newer')
        return setStatus('failed')
      }
      if (!localeFailed) setLocale(result.locale ?? 'en')
      setGuest(result.guest)
      setResume(current => current ?? { partner: result.resume, self: result.selfResume })
      setStatus('ready')
    })
    return () => controller.abort()
  }, [editing, refresh, temporary, localeFailed])
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t('shell.title')
  }, [locale, t])

  const [aiFailed, setAiFailed] = useState(false)
  const [unsaved, setUnsaved] = useState<UnsavedPlan[]>([])
  const temporaryAllowance = useRef<AllowanceSetting['value'] | null>(null)
  const updatePlans = (change: (guest: Guest) => Guest) => {
    if (!temporary) return setRefresh(count => count + 1)
    setGuest(current => current && change(current))
  }
  const setAiPlans = async (enabled: boolean) => {
    if (!profileId) return
    const aiToken = enabled ? crypto.randomUUID() : undefined
    setAiFailed(false)
    try {
      if (!temporary) await setPlanAccess(profileId, aiToken)
      setGuest(current => current?.partner.id === profileId ? { ...current, aiToken } : current)
      if (!temporary) setRefresh(count => count + 1)
    } catch {
      setAiFailed(true)
    }
  }
  const session = { temporaryAllowance, aiPlans: !!guest?.aiToken, setAiPlans, aiFailed, updatePlans, unsaved, setUnsaved, temporary, start, notice: temporary ? null : notice, setDrafts, localeFailed }
  const language = {
    t,
    locale,
    onLocaleChange: async (next: Locale) => {
      if (!temporary) setLocaleFailed((await saveLocale(next, guest?.partner.id ?? null)).status !== 'committed')
      setLocale(next)
    },
  }
  return { status, guest, setGuest, resume: resume ?? { partner: null, self: null }, setResume, language, session, retry: () => setRefresh(count => count + 1) }
}

// Remount the whole workspace so delayed callbacks can only update an unmounted tree.
export function useWorkspaceReset() {
  const [reset, setReset] = useState<{ key: number; message: MessageKey | null; locale: Locale | null }>({
    key: 0,
    message: null,
    locale: null,
  })
  const restart = (message: MessageKey | null, locale: Locale | null = null) =>
    setReset(previous => ({ key: previous.key + 1, message, locale }))
  useEffect(() => {
    const invalidate = () => restart(null)
    const changed = (event: MessageEvent) => {
      if (event.data?.type === 'erased') invalidate()
    }
    const hide = (event: PageTransitionEvent) => {
      if (event.persisted) document.documentElement.hidden = true
    }
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) invalidate()
    }
    databaseEvents.addEventListener('invalidated', invalidate)
    changes?.addEventListener('message', changed)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', restore)
    return () => {
      databaseEvents.removeEventListener('invalidated', invalidate)
      changes?.removeEventListener('message', changed)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', restore)
    }
  }, [])
  return { reset, restart }
}
