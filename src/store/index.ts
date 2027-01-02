import { questions, type Question, type QuestionId, type Role } from '../catalog'
import { validateDraft, type AnswerDraft, type DraftIssue } from '../catalog/validate'
import type { Locale } from '../i18n'
import { request, transact, writeForProfile } from './database'
import type { storeSettledPlans } from './plans'
import {
  clearedKey, filtersKey, nicknameLimit, noFilters, selfProfile, validFilters, workspaceProfileId, type Answer, type AnswerMap,
  type AiSetting, type SavedPlan, type AskListItem, type ClearedSetting, type FiltersSetting, type Guest, type LocaleSetting, type PlanFilters, type Profile, type RemovedSetting, type ResumeSetting, type Workspace,
} from './records'

export type { Answer, Guest, PlanFilters, Profile } from './records'

export { nicknameLimit, selfProfile }

type StorageFailure = { status: 'storage-failure'; error: unknown }
export type SaveResult =
  | { status: 'committed'; answer: Answer }
  | { status: 'temporary'; answer: Answer }
  | { status: 'invalid'; issues: DraftIssue[] }
  | { status: 'conflict'; current: Answer | null }
  | StorageFailure
export type ProfileDetails = Pick<Profile, 'nickname' | 'pronouns'>
export type SaveProfileResult =
  | { status: 'committed'; profile: Profile }
  | { status: 'temporary'; profile: Profile }
  | { status: 'invalid' }
  | { status: 'conflict'; current: Profile }
  | StorageFailure
export type ClearResult = { status: 'committed' | 'temporary' } | Extract<SaveResult, { status: 'conflict' | 'storage-failure' }>

const storageFailure = (error: unknown): StorageFailure => ({ status: 'storage-failure', error })

export function workspaceExists(profileId: string) {
  return transact(['profiles'], 'readonly', async transaction => {
    const current = await request(transaction.objectStore('profiles').index('role').getKey('partner'))
    return current === profileId
  }).catch(storageFailure)
}

export function loadGuest() {
  return transact(['profiles', 'answers', 'askList', 'settings', 'plans'], 'readonly', async transaction => {
    const locale: LocaleSetting | undefined = await request(transaction.objectStore('settings').get('locale'))
    const resume: ResumeSetting | undefined = await request(transaction.objectStore('settings').get('resume'))
    const selfResume: ResumeSetting | undefined = await request(transaction.objectStore('settings').get('resume:self'))
    const partner = await findPartner(transaction)
    return {
      status: 'loaded' as const,
      locale: locale?.value === 'fil' || locale?.value === 'en' ? locale.value : null,
      resume: questions.find(question => question.id === resume?.value)?.id ?? null,
      selfResume: questions.find(question => question.id === selfResume?.value)?.id ?? null,
      guest: partner ? await readGuest(transaction, partner) : null,
    }
  }).catch(storageFailure)
}

// If another tab already created the guest, that guest is returned unchanged.
export async function createGuest(draft: ProfileDetails, temporary = false) {
  const nickname = draft.nickname.trim()
  if (!nickname || nickname.length > nicknameLimit) return { status: 'invalid' as const }
  const profile: Profile = { id: crypto.randomUUID(), role: 'partner', nickname, pronouns: draft.pronouns }
  if (temporary) return { status: 'temporary' as const, guest: { partner: profile, answers: {}, self: {}, flags: [], filters: noFilters } satisfies Guest }
  const result = await transact(['workspace', 'profiles', 'answers', 'askList', 'settings', 'plans'], 'readwrite', async transaction => {
    const existing = await findPartner(transaction)
    const workspace: Workspace = { id: crypto.randomUUID(), createdAt: Date.now() }
    const partner = existing ?? profile
    if (!existing) {
      await request(transaction.objectStore('workspace').add(workspace))
      await request(transaction.objectStore('profiles').add(partner))
    }
    return { status: 'committed' as const, guest: await readGuest(transaction, partner) }
  }).catch(storageFailure)
  if (result.status === 'committed') requestPersistence()
  return result
}

async function requestPersistence() {
  try {
    await navigator.storage?.persist?.()
  } catch {
    // Persistence is optional. The guest has already committed.
  }
}

// started is the profile the draft began from. A profile has no revision, so its details are compared instead.
export async function saveProfile(started: Profile, draft: ProfileDetails, temporary = false): Promise<SaveProfileResult> {
  const nickname = draft.nickname.trim()
  if (!nickname || nickname.length > nicknameLimit) return { status: 'invalid' }
  const profile: Profile = { ...started, nickname, pronouns: draft.pronouns }
  if (temporary) return { status: 'temporary', profile }
  return writeForProfile(started.id, [], async (transaction): Promise<SaveProfileResult> => {
    const profiles = transaction.objectStore('profiles')
    const current: Profile = await request(profiles.get(started.id))
    if (current.nickname !== started.nickname || current.pronouns !== started.pronouns) return { status: 'conflict', current }
    await request(profiles.put(profile))
    return { status: 'committed', profile }
  }).catch(storageFailure)
}

export function saveLocale(value: Locale, profileId: string | null) {
  const setting: LocaleSetting = { key: 'locale', value }
  return writeForProfile(profileId, ['settings'], async transaction => {
    await request(transaction.objectStore('settings').put(setting))
    return { status: 'committed' as const }
  }).catch(storageFailure)
}

// Each tab keeps its own place, so this reports no committed status and other tabs do not refresh.
export function saveResume(value: QuestionId | null, profileId: string, role: Role = 'partner') {
  const key = role === 'self' ? 'resume:self' : 'resume'
  return writeForProfile(profileId, ['settings'], async transaction => {
    const settings = transaction.objectStore('settings')
    if (value) await request(settings.put({ key, value } satisfies ResumeSetting))
    if (!value) await request(settings.delete(key))
  }).catch(storageFailure)
}

export async function saveFilters(value: PlanFilters, profileId: string, temporary = false) {
  if (temporary) return { status: 'temporary' as const }
  return writeForProfile(profileId, ['settings'], async transaction => {
    await request(transaction.objectStore('settings').put({ key: filtersKey(profileId), value } satisfies FiltersSetting))
    return { status: 'committed' as const }
  }).catch(storageFailure)
}

// expectedRevision is the revision the draft started from, or 0 when the question had no answer.
export async function saveAnswer(
  subject: Profile,
  question: Question,
  draft: AnswerDraft,
  expectedRevision: number,
  temporary = false,
): Promise<SaveResult> {
  const validation = validateDraft(question, subject.role, draft)
  if (!validation.valid) return { status: 'invalid', issues: validation.issues }
  const answer: Answer = {
    ...validation.content,
    profileId: subject.id,
    questionId: question.id,
    revision: expectedRevision + 1,
    updatedAt: Date.now(),
  }
  // No cleared revision is kept here, so the time keeps an answer entered again from matching a plan made with the old one.
  if (temporary) return { status: 'temporary', answer: { ...answer, revision: Math.max(answer.revision, answer.updatedAt) } }
  return changeAnswer(subject, async (transaction): Promise<SaveResult> => {
    const answers = transaction.objectStore('answers')
    const current: Answer | undefined = await request(answers.get([subject.id, question.id]))
    if ((current?.revision ?? 0) !== expectedRevision) return { status: 'conflict', current: current ?? null }
    const cleared: ClearedSetting | undefined =
      await request(transaction.objectStore('settings').get(clearedKey(subject.id, question.id)))
    const stored = { ...answer, revision: Math.max(expectedRevision, cleared?.value ?? 0) + 1 }
    if (subject.role === 'self') await request(transaction.objectStore('profiles').put(subject))
    await request(answers.put(stored))
    return { status: 'committed', answer: stored }
  }).catch(storageFailure)
}

// expectedRevision is the revision the user was looking at when they chose to clear.
export async function clearAnswer(
  subject: Profile,
  question: Question,
  expectedRevision: number,
  temporary = false,
): Promise<ClearResult> {
  if (temporary) return { status: 'temporary' }
  return changeAnswer(subject, async (transaction): Promise<ClearResult> => {
    const answers = transaction.objectStore('answers')
    const current: Answer | undefined = await request(answers.get([subject.id, question.id]))
    if (!current) return { status: 'committed' }
    if (current.revision !== expectedRevision) return { status: 'conflict', current }
    const cleared: ClearedSetting = { key: clearedKey(subject.id, question.id), value: current.revision }
    await request(answers.delete([subject.id, question.id]))
    await request(transaction.objectStore('settings').put(cleared))
    return { status: 'committed' }
  }).catch(storageFailure)
}

// An answer and its effect on saved plans are stored together. Waiting for an import would end the transaction,
// so it starts again once the plan rules are loaded. A guest without plans never loads them.
async function changeAnswer<T extends { status: string }>(subject: Profile, change: (transaction: IDBTransaction) => Promise<T>) {
  const run = (settle?: typeof storeSettledPlans) =>
    writeForProfile(workspaceProfileId(subject), ['answers', 'settings', 'askList', 'plans'], async transaction => {
      const affected = subject.role === 'partner' && await request(transaction.objectStore('plans').count()) > 0
      if (!affected) return change(transaction)
      if (!settle) return null
      const before = await readGuest(transaction, subject)
      const result = await change(transaction)
      if (result.status === 'committed') await settle(transaction, before, await readGuest(transaction, subject))
      return result
    })
  const result = await run()
  if (result) return result
  const { storeSettledPlans: settle } = await import('./plans')
  return (await run(settle))!
}

// Membership only, so repeating a change is harmless. Saving or clearing an answer never touches it.
export async function saveFlag(subject: Profile, questionId: QuestionId, flagged: boolean, temporary = false) {
  if (temporary) return { status: 'temporary' as const }
  return writeForProfile(subject.id, ['askList'], async transaction => {
    const askList = transaction.objectStore('askList')
    const item: AskListItem = { profileId: subject.id, questionId }
    if (flagged) await request(askList.put(item))
    if (!flagged) await request(askList.delete([subject.id, questionId]))
    return { status: 'committed' as const }
  }).catch(storageFailure)
}

function findPartner(transaction: IDBTransaction): Promise<Profile | undefined> {
  return request(transaction.objectStore('profiles').index('role').get('partner'))
}

export async function readGuest(transaction: IDBTransaction, partner: Profile): Promise<Guest> {
  const ai: AiSetting | undefined = await request(transaction.objectStore('settings').get('aiPlans'))
  const removed: RemovedSetting | undefined = await request(transaction.objectStore('settings').get('removedPlans'))
  const plans: SavedPlan[] = await request(transaction.objectStore('plans').getAll(IDBKeyRange.bound([partner.id], [partner.id, []])))
  const flags: AskListItem[] = await request(transaction.objectStore('askList').getAll(IDBKeyRange.bound([partner.id], [partner.id, []])))
  const filters: FiltersSetting | undefined = await request(transaction.objectStore('settings').get(filtersKey(partner.id)))
  return {
    partner,
    aiToken: ai?.value,
    deletedPlans: ai?.deleted,
    removedPlans: removed?.value,
    plans,
    answers: await readAnswers(transaction, partner),
    self: await readAnswers(transaction, selfProfile(partner.id)),
    flags: flags.map(flag => flag.questionId),
    filters: filters && validFilters(filters.value) ? filters.value : noFilters,
  }
}

async function readAnswers(transaction: IDBTransaction, profile: Profile): Promise<AnswerMap> {
  const answers: Answer[] = await request(
    transaction.objectStore('answers').getAll(IDBKeyRange.bound([profile.id], [profile.id, []])),
  )
  return Object.fromEntries(answers.map(answer => [answer.questionId, answer]))
}

export function setPlanAccess(profileId: string, token?: string) {
  return writeForProfile(profileId, ['settings'], async transaction => {
    const settings = transaction.objectStore('settings')
    if (token) await request(settings.put({ key: 'aiPlans', value: token } satisfies AiSetting))
    if (!token) await request(settings.delete('aiPlans'))
    return { status: 'committed' as const }
  })
}
