import { useSyncExternalStore } from 'react'

const KEY = 'homecare_session'
const CHANGED = 'homecare-session-changed'

export interface Session {
  role: 'customer' | 'technician' | 'admin'
  token: string
  id: string
  name: string
  email?: string
}

let cachedRaw: string | null = null
let cached: Session | null = null
let signedOutFrom: string | null = null

/** Returns the same object until storage changes, as useSyncExternalStore requires. */
export function getSession(): Session | null {
  const raw = localStorage.getItem(KEY)
  if (raw === cachedRaw) return cached
  cachedRaw = raw
  try {
    const value = raw ? (JSON.parse(raw) as Session) : null
    cached = value?.token && value.role ? value : null
  } catch {
    cached = null
  }
  return cached
}

export function setSession(session: Session | null, byUser = false) {
  signedOutFrom = byUser ? window.location.pathname + window.location.search : null
  if (session) localStorage.setItem(KEY, JSON.stringify(session))
  else localStorage.removeItem(KEY)
  window.dispatchEvent(new Event(CHANGED))
}

/** Unlike an expired session, signing out must not send the next person to this one's last page. */
export function signOut() {
  setSession(null, true)
}

/** Only the page left by signing out is forgotten; one opened afterwards is a new wish. */
export const wasLeftBySigningOut = (path: string) => path === signedOutFrom

function subscribe(listener: () => void) {
  window.addEventListener('storage', listener)
  window.addEventListener(CHANGED, listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(CHANGED, listener)
  }
}

export const useSession = () => useSyncExternalStore(subscribe, getSession)
