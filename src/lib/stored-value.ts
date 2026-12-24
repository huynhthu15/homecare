import { useCallback, useSyncExternalStore } from 'react'

export const CHANGED = 'homecare-stored-value'

const subscribe = (listener: () => void) => {
  window.addEventListener('storage', listener)
  window.addEventListener(CHANGED, listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(CHANGED, listener)
  }
}

/** Text kept on this device and shared by every component that reads the same key. */
export function useStoredValue(key: string) {
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key))
  const setValue = useCallback((next: string) => {
    localStorage.setItem(key, next)
    window.dispatchEvent(new Event(CHANGED))
  }, [key])
  return [value, setValue] as const
}

/** A list of ids kept on this device; anything unreadable counts as empty. */
export function useStoredList(key: string) {
  const [raw, setRaw] = useStoredValue(key)
  let list: string[] = []
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (Array.isArray(parsed)) list = parsed.map(String)
  } catch {
    // Fall through to the empty list.
  }
  const setList = useCallback((next: string[]) => setRaw(JSON.stringify(next)), [setRaw])
  return [list, setList] as const
}
