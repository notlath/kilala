export type StoreName = 'workspace' | 'profiles' | 'answers' | 'askList' | 'settings'

const upgrades: ((database: IDBDatabase) => void)[] = [
  database => {
    database.createObjectStore('workspace', { keyPath: 'id' })
    database.createObjectStore('profiles', { keyPath: 'id' }).createIndex('role', 'role', { unique: true })
    database.createObjectStore('answers', { keyPath: ['profileId', 'questionId'] })
    database.createObjectStore('askList', { keyPath: ['profileId', 'questionId'] })
    database.createObjectStore('settings', { keyPath: 'key' })
  },
]

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open('kilala', upgrades.length)
    opening.onupgradeneeded = event =>
      upgrades.slice(event.oldVersion).forEach(upgrade => upgrade(opening.result))
    opening.onsuccess = () => resolve(opening.result)
    opening.onerror = () => reject(opening.error)
  })
}

export function request<T>(pending: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    pending.onsuccess = () => resolve(pending.result)
    pending.onerror = () => reject(pending.error)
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
      transaction.abort()
      throw error
    })
    const [result] = await Promise.all([running, completed])
    return result
  } finally {
    database.close()
  }
}
