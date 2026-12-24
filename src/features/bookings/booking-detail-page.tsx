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
import { useBookingOptions, usePayments, useTracking } from '@/lib/queries'
import { formatAppointment } from '@/lib/schedule'
import type { Booking, BookingOptions, Payment } from '@/lib/types'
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
      <Loaded queries={[useTracking(id), useBookingOptions(), usePayments()]}>{(tracking, options, payments) => <Detail tracking={tracking} options={options} payments={payments} />}</Loaded>
    </>
  )
}

function costText(booking: Booking) {
  if (booking.source === 'warranty') return 'Miễn phí, bảo hành'
  if (booking.amount === 0) return 'Miễn phí'
  const paid = booking.refundedAmount ? ' (đã hoàn tiền)' : isPaid(booking) && !booking.cashDue ? ' (đã thanh toán)' : ''
  return formatCurrency(booking.amount) + paid
}

const column = 'contents lg:block lg:min-w-0 lg:space-y-4'

function Detail({ tracking, options, payments }: { tracking: Tracking; options: BookingOptions; payments: Payment[] }) {
  const { booking, job, location, report, review } = tracking
  const { step } = statusInfo(booking.status)
  const finished = step === 4
  const paid = payments.find((item) => item.id === booking.paymentId)
  const rows = [
    ['Thời gian', formatAppointment(booking)],
    ['Địa chỉ', booking.address || 'Chưa có'],
    ['Thiết bị', booking.deviceName],
    ['Mức độ', booking.priority !== 'Tiêu chuẩn' && booking.priority],
    ['Dịch vụ thêm', options.addOns.filter((item) => booking.addOns?.includes(item.id)).map((item) => item.label).join(', ')],
    ['Tiền dịch vụ', costText(booking)],
    ['Đã trả, gồm phí thanh toán', paid && !booking.cashDue && paid.amount !== booking.amount && formatCurrency(paid.amount)],
    ['Trả tiền mặt cho kỹ thuật viên', booking.status !== 'Từ chối' && booking.cashDue && formatCurrency(booking.cashDue)],
    ['Ghi chú', booking.note],
    ['Lý do hủy', booking.cancelReason],
  ].filter(([, value]) => value)

  // While the technician is coming the map comes first, after the visit its result; the history can wait.
  const later = finished || (step === 2 && Boolean(location))
  const progress = <Card title="Tiến độ" className={later ? 'order-1 lg:order-none' : undefined}><ProgressTimeline booking={booking} job={job} /></Card>

  return (
    <>
      <PageHeader title={booking.service} description={`Mã lịch hẹn ${booking.id}`} action={<BookingActions booking={booking} />} />
      <p aria-live="polite" className="-mt-3 mb-5"><StatusBadge status={booking.status} /></p>
      {/* On phones both columns become one list, so the order can follow what matters now. */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={column}>
          {!later && progress}
          <LiveLocation location={location} booking={booking} />
          {report && <ReportCard report={report} />}
          {finished && booking.source !== 'warranty' && <ReviewCard booking={booking} review={review} />}
          <WarrantyCard booking={booking} />
          {later && progress}
        </div>
        <div className={column}>
          <TechnicianCard {...tracking} />
          <Card title="Thông tin lịch hẹn" className={later ? 'order-2 lg:order-none' : undefined}>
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
