import { readPlan } from '../plans/readPlan'
import { dateIdeas } from '../recommend/catalog/dates'
import { questions, sources } from '../catalog'
import { draftFrom, validateDraft } from '../catalog/validate'
import { clearedKey, filtersKey, nicknameLimit, validAllowance, validFilters, type Answer, type AskListItem, type Profile, type SavedPlan, type Setting, type Workspace } from './records'

export const databaseEvents = new EventTarget()
export const changes = openChannel()

function openChannel() {
  try {
    return new BroadcastChannel('kilala')
  } catch {
    // Storage restrictions can also deny channel access before the app renders.
    return null
  }
}

export type StoreName = 'workspace' | 'profiles' | 'answers' | 'askList' | 'settings' | 'plans'

type Upgrade = (database: IDBDatabase, transaction: IDBTransaction) => void | Promise<void>

export const upgrades: readonly Upgrade[] = [
  database => {
    database.createObjectStore('workspace', { keyPath: 'id' })
    database.createObjectStore('profiles', { keyPath: 'id' }).createIndex('role', 'role', { unique: true })
    database.createObjectStore('answers', { keyPath: ['profileId', 'questionId'] })
    database.createObjectStore('askList', { keyPath: ['profileId', 'questionId'] })
    database.createObjectStore('settings', { keyPath: 'key' })
  },
  database => {
    database.createObjectStore('plans', { keyPath: ['profileId', 'ideaId'] })
  },
]

export function openDatabase(steps = upgrades) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open('kilala', steps.length)
    opening.onblocked = () => databaseEvents.dispatchEvent(new Event('blocked'))
    opening.onupgradeneeded = event => {
      const transaction = opening.transaction!
      migrate(transaction, steps.slice(event.oldVersion)).catch(() => abort(transaction))
    }
    opening.onsuccess = () => {
      const database = opening.result
      database.onversionchange = () => {
        database.close()
        databaseEvents.dispatchEvent(new Event('versionchange'))
      }
      databaseEvents.dispatchEvent(new Event('settled'))
      resolve(database)
    }
    opening.onerror = () => {
      databaseEvents.dispatchEvent(new Event('settled'))
      reject(opening.error)
    }
  })
}

// Only await IndexedDB requests here so the versionchange transaction stays active.
async function migrate(transaction: IDBTransaction, steps: readonly Upgrade[]) {
  for (const step of steps) await step(transaction.db, transaction)

  const read = <T>(name: StoreName): Promise<T[]> => request(transaction.objectStore(name).getAll())
  const [workspaces, profiles, answers, flags, settings, plans] = await Promise.all([
    read<Workspace>('workspace'), read<Profile>('profiles'), read<Answer>('answers'),
    read<AskListItem>('askList'), read<Setting>('settings'),
    transaction.db.objectStoreNames.contains('plans') ? read<SavedPlan>('plans') : [],
  ])
  const validTime = (time: number) => Number.isSafeInteger(time) && time >= 0
  const validId = (id: string) => typeof id === 'string' && id.trim().length > 0
  const validRevision = (revision: number) => Number.isSafeInteger(revision) && revision > 0
  const validSetting = (row: Setting) => {
    if (row.key === 'aiPlans') return validId(row.value) && profiles.some(profile => profile.role === 'partner')
      && (row.deleted === undefined || (typeof row.deleted === 'object' && !Array.isArray(row.deleted)
        && Object.entries(row.deleted).every(([id, token]) => dateIdeas.some(idea => idea.id === id) && validId(token))))
    if (row.key === 'removedPlans') return profiles.some(profile => profile.role === 'partner')
      && typeof row.value === 'object' && row.value !== null && !Array.isArray(row.value)
      && Object.entries(row.value).every(([id, reason]) => dateIdeas.some(idea => idea.id === id) && ['limits', 'unsuitable'].includes(reason))
    if (row.key === 'allowance') return validAllowance(row.value)
    if (row.key === 'locale') return ['en', 'fil'].includes(row.value)
    if (row.key === 'resume' || row.key === 'resume:self') return questions.some(question => question.id === row.value)
    if (typeof row.value === 'object') return validFilters(row.value)
      && profiles.some(profile => profile.role === 'partner' && filtersKey(profile.id) === row.key)
    return validRevision(row.value)
      && profiles.some(profile => questions.some(question => clearedKey(profile.id, question.id) === row.key))
  }
  const valid = workspaces.length === (profiles.length ? 1 : 0)
    && workspaces.every(row => validId(row.id) && validTime(row.createdAt))
    && profiles.every(row => validId(row.id) && ['partner', 'self'].includes(row.role)
      && (row.role === 'self' || validId(row.nickname)) && row.nickname.length <= nicknameLimit
      && (row.pronouns === null || ['she', 'he', 'they'].includes(row.pronouns)))
    && settings.every(validSetting)
    && plans.every(row => profiles.some(profile => profile.role === 'partner' && profile.id === row.profileId)
      && dateIdeas.some(idea => idea.id === row.ideaId)
      && validId(row.id) && validId(row.model) && validRevision(row.promptVersion)
      && ['en', 'fil'].includes(row.language) && typeof row.plan === 'object' && readPlan(row.plan)
      && typeof row.revisions === 'object' && !Array.isArray(row.revisions)
      && Object.entries(row.revisions).every(([id, revision]) =>
        questions.some(question => question.id === id) && validRevision(revision)))
    && flags.every(row => profiles.some(profile => profile.id === row.profileId && profile.role === 'partner')
      && questions.some(question => question.id === row.questionId))
    && answers.every(row => {
      const profile = profiles.find(item => item.id === row.profileId)
      const question = questions.find(item => item.id === row.questionId)
      return profile && question && validRevision(row.revision)
        && validTime(row.updatedAt) && row.value.type === question.type
        && (row.source === null || sources.some(source => source.id === row.source))
        && validateDraft(question, profile.role, draftFrom(row)).valid
    })
  if (!valid) abort(transaction)
}

function abort(transaction: IDBTransaction) {
  try {
    transaction.abort()
  } catch {
    // A failed request can already have aborted the transaction. Keep its original error.
  }
}

export function request<T>(pending: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    pending.onsuccess = () => resolve(pending.result)
    pending.onerror = () => reject(pending.error)
  })
}

// The profile ID is fresh for each workspace. Check it under the same lock as the write.
export function writeForProfile<T>(
  profileId: string | null,
  stores: StoreName[],
  run: (transaction: IDBTransaction) => Promise<T>,
) {
  return transact(['profiles', ...stores], 'readwrite', async transaction => {
    const profiles = transaction.objectStore('profiles')
    const current = profileId === null
      ? await request(profiles.index('role').getKey('partner'))
      : await request(profiles.getKey(profileId))
    if ((current ?? null) !== profileId) {
      databaseEvents.dispatchEvent(new Event('invalidated'))
      throw new DOMException('Workspace changed', 'AbortError')
    }
    return run(transaction)
  })
}

// Resolves only after the transaction completes. The connection closes each time so no idle tab blocks an upgrade.
export async function transact<T>(
  stores: StoreName[],
  mode: 'readonly' | 'readwrite',
  run: (transaction: IDBTransaction) => Promise<T>,
) {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(stores, mode)
    const completed = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error ?? new DOMException('Transaction aborted', 'AbortError'))
    })
    const running = run(transaction).catch((error: unknown) => {
      abort(transaction)
      throw error
    })
    const [result] = await Promise.all([running, completed])
    if (mode === 'readwrite' && result && typeof result === 'object' && 'status' in result && result.status === 'committed') {
      changes?.postMessage({ type: 'committed' })
    }
    return result
  } finally {
    database.close()
  }
}
