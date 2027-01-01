import { removeShell } from '../shell'
import { changes, databaseEvents, request, transact, writeForProfile, type StoreName } from './database'

const stores: StoreName[] = ['workspace', 'profiles', 'answers', 'askList', 'settings', 'plans']

async function verifyEmpty(transaction: IDBTransaction) {
  const counts = await Promise.all(stores.map(name => request(transaction.objectStore(name).count())))
  if (counts.some(count => count !== 0)) throw new Error('Records remain')
}

function clearRecords(profileId: string) {
  // A blocked open cannot be cancelled. A late transaction must stop before its first clear.
  return new Promise<void>((resolve, reject) => {
    const waiting = new AbortController()
    const timeout = setTimeout(() => {
      waiting.abort()
      reject(waiting.signal.reason)
    }, 4000)
    writeForProfile(profileId, stores, async transaction => {
      clearTimeout(timeout)
      waiting.signal.throwIfAborted()
      await Promise.all(stores.map(name => request(transaction.objectStore(name).clear())))
      await verifyEmpty(transaction)
    }).then(resolve, reject).finally(() => clearTimeout(timeout))
  })
}

export async function erase(profileId: string, recordsCleared: boolean) {
  if (!recordsCleared) {
    // A late plan reply would find no workspace and reset this tab, hiding the result of the erase.
    databaseEvents.dispatchEvent(new Event('erasing'))
    try {
      await clearRecords(profileId)
    } catch {
      return 'failed'
    }
    changes?.postMessage({ type: 'erased' })
  }

  try {
    await removeShell()
    await transact(stores, 'readonly', verifyEmpty)
    return 'deleted'
  } catch {
    return 'partial'
  }
}
