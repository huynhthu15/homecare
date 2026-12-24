import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigation } from 'react-router-dom'

const PATIENCE_MS = 150

/** Shows that a page is on its way, and moves the keyboard to it once it is there. */
export function RouteFeedback() {
  const loading = useNavigation().state === 'loading'
  const { pathname } = useLocation()
  const [slow, setSlow] = useState(false)
  const shown = useRef(pathname)

  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setSlow(true), PATIENCE_MS)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [loading])

  useEffect(() => {
    if (shown.current === pathname) return
    shown.current = pathname
    // Only when the link that was followed is gone; focus inside menus and dialogs is left alone.
    if (document.activeElement === document.body) document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])

  return slow ? <div aria-hidden className="fixed inset-x-0 top-0 z-50 h-[3px] bg-primary motion-safe:animate-pulse" /> : null
}
