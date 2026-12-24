import { ArrowLeft, MessageCircle, Phone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/badge'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Avatar } from '@/components/ui/avatar'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { isPaid, statusInfo } from '@/lib/booking-status'
import { formatCurrency, formatRating } from '@/lib/format'
import { useBookingOptions, useTracking } from '@/lib/queries'
import { formatAppointment } from '@/lib/schedule'
import type { Booking, BookingOptions } from '@/lib/types'
import type { Tracking } from '@/lib/visit-types'
import { BookingActions } from './booking-actions'
import { LiveLocation } from './live-location'
import { ProgressTimeline } from './progress-timeline'
import { ReportCard } from './report-card'
import { ReviewCard } from './review-card'
import { WarrantyCard } from './warranty-card'

export default function BookingDetailPage() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to="/bookings" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Lịch hẹn</Link>
      <Loaded queries={[useTracking(id), useBookingOptions()]}>{(tracking, options) => <Detail tracking={tracking} options={options} />}</Loaded>
    </>
  )
}

function costText(booking: Booking) {
  if (booking.source === 'warranty') return 'Miễn phí, bảo hành'
  if (booking.amount === 0) return 'Miễn phí'
  const paid = booking.refundedAmount ? ' (đã hoàn tiền)' : isPaid(booking) && !booking.cashDue ? ' (đã thanh toán)' : ''
  return formatCurrency(booking.amount) + paid
}

function Detail({ tracking, options }: { tracking: Tracking; options: BookingOptions }) {
  const { booking, job, location, report, review } = tracking
  const finished = statusInfo(booking.status).step === 4
  const rows = [
    ['Thời gian', formatAppointment(booking)],
    ['Địa chỉ', booking.address || 'Chưa có'],
    ['Thiết bị', booking.deviceName],
    ['Mức độ', booking.priority !== 'Tiêu chuẩn' && booking.priority],
    ['Dịch vụ thêm', options.addOns.filter((item) => booking.addOns?.includes(item.id)).map((item) => item.label).join(', ')],
    ['Chi phí', costText(booking)],
    ['Trả tiền mặt cho kỹ thuật viên', booking.status !== 'Từ chối' && booking.cashDue && formatCurrency(booking.cashDue)],
    ['Ghi chú', booking.note],
    ['Lý do hủy', booking.cancelReason],
  ].filter(([, value]) => value)

  return (
    <>
      <PageHeader title={booking.service} description={`Mã lịch hẹn ${booking.id}`} action={<BookingActions booking={booking} />} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <Card title="Tiến độ" action={<span aria-live="polite"><StatusBadge status={booking.status} /></span>}>
            <ProgressTimeline booking={booking} job={job} />
          </Card>
          <LiveLocation location={location} booking={booking} />
          {report && <ReportCard report={report} />}
          {finished && booking.source !== 'warranty' && <ReviewCard booking={booking} review={review} />}
          <WarrantyCard booking={booking} />
        </div>
        <div className="min-w-0 space-y-4">
          <TechnicianCard {...tracking} />
          <Card title="Thông tin lịch hẹn">
            <dl className="space-y-3 text-sm">
              {rows.map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
            {booking.parentId && <Link to={`/bookings/${encodeURIComponent(booking.parentId)}`} className={buttonClass('ghost', '-ml-4 mt-2')}>Xem lần sửa trước</Link>}
          </Card>
        </div>
      </div>
    </>
  )
}

function TechnicianCard({ booking, technician }: Tracking) {
  const stopped = statusInfo(booking.status).step === -1
  return (
    <Card title="Kỹ thuật viên">
      <div className="flex items-center gap-3">
        <Avatar name={booking.technician || 'HomeCare'} className="size-12" />
        <div>
          <p className="font-semibold">{booking.technician || 'Đang phân công'}</p>
          {technician && <p className="text-sm text-muted">{technician.role}, {formatRating(technician.rating)}/5</p>}
        </div>
      </div>
      {technician && (
        <div className="mt-4 grid gap-2">
          {!stopped && (
            <>
              <Link to={`/messages/${encodeURIComponent(booking.id)}`} className={buttonClass('secondary')}><MessageCircle size={18} aria-hidden />Nhắn tin</Link>
              <a href={`tel:${technician.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone size={18} aria-hidden />Gọi {technician.phone}</a>
            </>
          )}
          <Link to={`/technicians/${encodeURIComponent(technician.id)}`} className={buttonClass('ghost')}>Xem hồ sơ và đánh giá</Link>
        </div>
      )}
    </Card>
  )
}
