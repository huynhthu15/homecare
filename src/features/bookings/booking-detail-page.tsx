import { ArrowLeft, CreditCard, Phone, RotateCcw } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/badge'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Avatar } from '@/components/ui/avatar'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { isPaid, needsPayment } from '@/lib/booking-status'
import { formatCurrency } from '@/lib/format'
import { useTracking } from '@/lib/queries'
import { formatAppointment } from '@/lib/schedule'
import type { Tracking } from '@/lib/types'
import { LiveLocation } from './live-location'
import { ProgressTimeline } from './progress-timeline'

export default function BookingDetailPage() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to="/bookings" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Lịch hẹn</Link>
      <Loaded queries={[useTracking(id)]}>{(tracking) => <Detail {...tracking} />}</Loaded>
    </>
  )
}

function Detail({ booking, job, technician, location, report }: Tracking) {
  const rows = [
    ['Thời gian', formatAppointment(booking)],
    ['Địa chỉ', booking.address || 'Chưa có'],
    ['Thiết bị', booking.deviceName],
    ['Chi phí', `${formatCurrency(booking.amount)}${isPaid(booking) && !booking.cashDue ? ' (đã thanh toán)' : ''}`],
    ['Trả tiền mặt cho kỹ thuật viên', booking.cashDue && formatCurrency(booking.cashDue)],
    ['Ghi chú', booking.note],
  ].filter(([, value]) => value)

  return (
    <>
      <PageHeader title={booking.service} description={`Mã lịch hẹn ${booking.id}`} action={<Actions booking={booking} />} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Card title="Tiến độ" action={<span aria-live="polite"><StatusBadge status={booking.status} /></span>}>
            <ProgressTimeline booking={booking} job={job} />
          </Card>
          <LiveLocation location={location} booking={booking} />
          {report && <ReportCard report={report} />}
        </div>
        <div className="space-y-4">
          <Card title="Kỹ thuật viên">
            <div className="flex items-center gap-3">
              <Avatar name={booking.technician || 'HomeCare'} className="size-12" />
              <div>
                <p className="font-semibold">{booking.technician || 'Đang phân công'}</p>
                {technician && <p className="text-sm text-muted">{technician.role}, {technician.rating}/5</p>}
              </div>
            </div>
            {technician?.phone && (
              <a href={`tel:${technician.phone.replace(/\s/g, '')}`} className={buttonClass('secondary', 'mt-4 w-full')}>
                <Phone size={18} aria-hidden />Gọi {technician.phone}
              </a>
            )}
          </Card>
          <Card title="Thông tin lịch hẹn">
            <dl className="space-y-3 text-sm">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
    </>
  )
}

function Actions({ booking }: Pick<Tracking, 'booking'>) {
  if (booking.status === 'Từ chối') {
    const again = booking.reminderId
      ? `?reminder=${encodeURIComponent(booking.reminderId)}`
      : booking.serviceId ? `?service=${encodeURIComponent(booking.serviceId)}` : ''
    return <Link to={`/book${again}`} className={buttonClass('cta')}><RotateCcw size={18} aria-hidden />Đặt lại</Link>
  }
  if (!needsPayment(booking)) return null
  return (
    <Link to={`/payments/${encodeURIComponent(booking.id)}`} className={buttonClass('cta')}>
      <CreditCard size={18} aria-hidden />Thanh toán {formatCurrency(booking.amount)}
    </Link>
  )
}

function ReportCard({ report }: { report: NonNullable<Tracking['report']> }) {
  const photos = [['Trước khi làm', report.beforePhoto], ['Sau khi làm', report.afterPhoto]] as const
  return (
    <Card title="Báo cáo hoàn thành" description={report.note || undefined}>
      <div className="grid grid-cols-2 gap-3">
        {photos.map(([label, source]) => (
          <figure key={label}>
            <img src={source} alt={label} className="aspect-[4/3] w-full rounded-control bg-subtle object-cover" />
            <figcaption className="mt-2 text-sm text-muted">{label}</figcaption>
          </figure>
        ))}
      </div>
    </Card>
  )
}
