import { MapPinned } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/states'
import { statusInfo } from '@/lib/booking-status'
import { formatClock } from '@/lib/format'
import type { Tracking } from '@/lib/visit-types'

const LocationMap = lazy(() => import('./location-map'))

export function LiveLocation({ location, booking }: Pick<Tracking, 'location' | 'booking'>) {
  if (location) {
    return (
      <Card title="Vị trí kỹ thuật viên" description={`Cập nhật lúc ${formatClock(location.createdAt)}, sai số khoảng ${location.accuracy || 'chưa rõ'}`}>
        <Suspense fallback={<Skeleton className="h-72" />}>
          <LocationMap lat={location.lat} lng={location.lng} />
        </Suspense>
      </Card>
    )
  }

  if (statusInfo(booking.status).step === 4 || statusInfo(booking.status).step === -1) return null

  return (
    <Card title="Vị trí kỹ thuật viên">
      <div className="flex gap-3 rounded-control bg-subtle p-4 text-sm">
        <MapPinned size={20} className="shrink-0 text-primary" aria-hidden />
        <p>Bản đồ sẽ hiện ở đây khi kỹ thuật viên bắt đầu di chuyển và bật chia sẻ vị trí.</p>
      </div>
    </Card>
  )
}
