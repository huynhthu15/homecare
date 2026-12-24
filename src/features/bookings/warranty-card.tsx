import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { isFinished } from '@/lib/booking-status'
import { formatDay } from '@/lib/format'
import { useBookings } from '@/lib/queries'
import type { Booking } from '@/lib/types'

/** Shown on finished visits that came with a warranty, until it runs out. */
export function WarrantyCard({ booking }: { booking: Booking }) {
  const open = (useBookings().data ?? []).find((item) => item.parentId === booking.id && !isFinished(item.status))
  if (!booking.warrantyUntil) return null
  const valid = Date.parse(booking.warrantyUntil) > Date.now()

  return (
    <Card title="Bảo hành" description={valid ? `Đến hết ngày ${formatDay(booking.warrantyUntil)}` : `Đã hết từ ngày ${formatDay(booking.warrantyUntil)}`}>
      {open && (
        <Link to={`/bookings/${encodeURIComponent(open.id)}`} className={buttonClass('secondary')}><ShieldCheck size={18} aria-hidden />Xem lịch bảo hành đang chờ</Link>
      )}
      {!open && valid && (
        <>
          <p className="text-sm">Lỗi cũ quay lại? Kỹ thuật viên đến kiểm tra miễn phí.</p>
          <Link to={`/bookings/${encodeURIComponent(booking.id)}/warranty`} className={buttonClass('secondary', 'mt-3')}><ShieldCheck size={18} aria-hidden />Yêu cầu bảo hành</Link>
        </>
      )}
      {!open && !valid && <p className="text-sm text-muted">Bạn vẫn có thể đặt một lịch mới cho dịch vụ này.</p>}
    </Card>
  )
}
