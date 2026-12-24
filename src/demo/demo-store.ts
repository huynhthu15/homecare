import type { Database } from '../../backend/src/api'
import { createSampleData } from '../../backend/src/sample-data'

const FRESH_FOR_MS = 24 * 3_600_000
const STORE = 'demo'

interface Saved {
  createdAt: number
  data: Database
}

const settled = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

let opened: Promise<IDBDatabase> | undefined

/** IndexedDB rather than localStorage: report photos would fill the 5 MB limit. */
function open() {
  opened ??= (() => {
    const request = indexedDB.open('homecare-demo', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    return settled(request)
  })()
  return opened
}

const objects = async (mode: IDBTransactionMode) => (await open()).transaction(STORE, mode).objectStore(STORE)

async function save(saved: Saved) {
  await settled((await objects('readwrite')).put(saved, STORE))
}

let createdAt = 0

/** Sample dates are relative to today, so data from an earlier day is replaced. */
export async function readDb(): Promise<Database> {
  const saved = (await settled((await objects('readonly')).get(STORE))) as Saved | undefined
  if (saved && Date.now() - saved.createdAt < FRESH_FOR_MS) {
    createdAt = saved.createdAt
    return saved.data
  }
  createdAt = Date.now()
  const data = createSampleData()
  await save({ createdAt, data })
  return data
}

export const writeDb = (data: Database) => save({ createdAt, data })

export async function resetDemo() {
  await settled((await objects('readwrite')).clear())
}
