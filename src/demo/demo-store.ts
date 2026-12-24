import { CHANGED } from '@/lib/stored-value'
import { dateKey } from '@/lib/schedule'
import type { Database } from '../../backend/src/api'
import { createSampleData } from '../../backend/src/sample-data'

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
  if (saved && dateKey(new Date(saved.createdAt)) === dateKey()) {
    createdAt = saved.createdAt
    return saved.data
  }
  if (saved) forgetLocalMarks()
  createdAt = Date.now()
  const data = createSampleData()
  await save({ createdAt, data })
  return data
}

export const writeDb = (data: Database) => save({ createdAt, data })

export async function resetDemo() {
  await settled((await objects('readwrite')).clear())
  forgetLocalMarks()
}

/** Ticked checklists, read notifications and booking drafts belong to the data that just went away. */
function forgetLocalMarks() {
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of Object.keys(storage)) if (/^homecare_(checklist|read|muted|draft|report)_/.test(key)) storage.removeItem(key)
  }
  window.dispatchEvent(new Event(CHANGED))
}
