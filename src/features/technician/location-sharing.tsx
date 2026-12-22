import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/api'

const SEND_EVERY_MS = 10_000

interface Sharing {
  jobId: string | null
  lastSentAt: string | null
  start: (jobId: string) => void
  stop: () => void
}

const SharingContext = createContext<Sharing | null>(null)

export function useLocationSharing() {
  const value = useContext(SharingContext)
  if (!value) throw new Error('useLocationSharing must be used inside LocationSharingProvider')
  return value
}

const positionError = (error: GeolocationPositionError) =>
  error.code === error.PERMISSION_DENIED
    ? 'Bạn chưa cho phép truy cập vị trí. Hãy bật quyền này trong trình duyệt.'
    : 'Không lấy được vị trí hiện tại.'

export function LocationSharingProvider({ children }: { children: ReactNode }) {
  const [jobId, setJobId] = useState<string | null>(null)
  const [lastSentAt, setLastSentAt] = useState<string | null>(null)
  const lastAttempt = useRef(0)

  useEffect(() => {
    if (!jobId) return
    lastAttempt.current = 0

    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (Date.now() - lastAttempt.current < SEND_EVERY_MS) return
        lastAttempt.current = Date.now()
        api('/technician/location', {
          method: 'POST',
          body: { lat: coords.latitude, lng: coords.longitude, accuracy: `${Math.round(coords.accuracy)} m`, jobId },
        }).then(
          () => setLastSentAt(new Date().toISOString()),
          (error: unknown) => {
            // A lost connection recovers with the next position; a refusal does not.
            if (error instanceof ApiError && error.status >= 400 && error.status < 500) setJobId(null)
          },
        )
      },
      (error) => {
        if (error.code === error.TIMEOUT) return
        toast.error(positionError(error))
        setJobId(null)
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    )
    return () => navigator.geolocation.clearWatch(watch)
  }, [jobId])

  const start = (id: string) => {
    if (!('geolocation' in navigator)) {
      toast.error('Trình duyệt này không hỗ trợ chia sẻ vị trí.')
      return
    }
    setLastSentAt(null)
    setJobId(id)
  }

  return <SharingContext.Provider value={{ jobId, lastSentAt, start, stop: () => setJobId(null) }}>{children}</SharingContext.Provider>
}
