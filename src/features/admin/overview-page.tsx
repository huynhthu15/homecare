import { ChevronRight, CircleCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BarList } from '@/components/ui/bar-list'
import { buttonClass } from '@/components/ui/button'
import { Card, cardClass } from '@/components/ui/card'
import { ColumnChart } from '@/components/ui/column-chart'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { isOver, statusInfo, upcomingBookings } from '@/lib/booking-status'
import { monthOf } from '@/lib/calendar'
import { formatCurrency } from '@/lib/format'
import { dateKey, formatAppointment } from '@/lib/schedule'
import { groupName, monthlyTotals, settled, totalsBy } from '@/lib/spending'
import type { Payment } from '@/lib/types'
import { useAdminBookings, useAdminPayments, type AdminBooking } from './admin-queries'
import { AdminStatus } from './admin-status'
import { attention, isToday, isWaiting } from './attention'

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Tổng quan" />
      <Loaded queries={[useAdminBookings(), useAdminPayments()]}>{(bookings, payments) => <Overview bookings={bookings} payments={payments} />}</Loaded>
    </>
  )
}

function Overview({ bookings, payments }: { bookings: AdminBooking[]; payments: Payment[] }) {
  const month = monthOf(dateKey())
  const todays = bookings.filter((item) => isToday(item))
  const underWay = bookings.filter((item) => [2, 3].includes(statusInfo(item.status).step))
  const problems = bookings.filter((item) => attention(item)).sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''))
  const coming = upcomingBookings(bookings).filter((item) => statusInfo(item.status).step < 2 && !attention(item)).slice(0, 5)
  const received = settled(payments)
  const thisMonth = received.filter((item) => monthOf(dateKey(new Date(item.createdAt))) === month)
  const domainOf = (item: Payment) => groupName(bookings.find((booking) => booking.id === item.bookingId)?.domain)

  const figures = [
    { label: 'Lịch hẹn hôm nay', value: todays.length, to: '/admin/bookings?view=today' },
    { label: 'Chờ kỹ thuật viên nhận', value: bookings.filter((item) => isWaiting(item)).length, to: '/admin/bookings?view=waiting' },
    { label: 'Cần xử lý', value: problems.length, to: '/admin/bookings?view=attention' },
    { label: 'Doanh thu tháng này', value: formatCurrency(thisMonth.reduce((sum, item) => sum + item.amount, 0)), to: '/admin/bookings?view=all' },
  ]

  return (
    <div className="space-y-4">
      <ul className={`${cardClass} grid grid-cols-2 divide-line overflow-hidden max-lg:divide-y lg:grid-cols-4 lg:divide-x [&>li:nth-child(2)]:max-lg:border-t-0`}>
        {figures.map((item) => (
          <li key={item.label}>
            <Link to={item.to} className="block h-full p-4 transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
              <span className="block text-2xl font-bold tabular-nums">{item.value}</span>
              <span className="text-sm text-muted">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
        <Card title="Cần xử lý">
          {problems.length === 0 && <p className="flex items-center gap-2 text-sm text-muted"><CircleCheck size={18} className="text-success" aria-hidden />Mọi lịch hẹn đang ổn.</p>}
          <ul className="divide-y divide-line">
            {problems.slice(0, 6).map((item) => <li key={item.id}><ProblemRow booking={item} /></li>)}
          </ul>
        </Card>
        <Card title="Lịch sắp tới" action={<Link to="/admin/bookings?view=active" className={buttonClass('ghost', '-my-2')}>Xem tất cả</Link>}>
          {coming.length === 0 && <p className="text-sm text-muted">Chưa có lịch nào.</p>}
          <ul className="divide-y divide-line">
            {coming.map((item) => (
              <li key={item.id}>
                <Link to={`/admin/bookings/${encodeURIComponent(item.id)}`} className="flex items-center justify-between gap-3 rounded-control py-3 transition-colors hover:bg-subtle">
                  <span className="min-w-0"><span className="block font-semibold">{item.service}</span><span className="text-sm text-muted">{formatAppointment(item)}, {item.technician}</span></span>
                  <AdminStatus status={item.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        </div>
        <Card title="Đang diễn ra">
          {underWay.length === 0 && <p className="text-sm text-muted">Chưa có ai đang làm.</p>}
          <ul className="divide-y divide-line">
            {underWay.map((item) => (
              <li key={item.id}>
                <Link to={`/admin/bookings/${encodeURIComponent(item.id)}`} className="block rounded-control py-3 transition-colors hover:bg-subtle">
                  <span className="block font-semibold">{item.technician}</span>
                  <span className="text-sm text-muted">{statusInfo(item.status).label}, {item.service.toLowerCase()} cho {item.customer}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Doanh thu theo tháng"><ColumnChart columns={monthlyTotals(received, 12)} format={formatCurrency} /></Card>
        <Card title="Theo nhóm dịch vụ, tháng này">
          {thisMonth.length === 0 ? <p className="text-sm text-muted">Tháng này chưa có doanh thu.</p> : <BarList bars={totalsBy(thisMonth, domainOf)} format={formatCurrency} />}
        </Card>
      </div>
      <p className="text-sm text-muted">Doanh thu chỉ tính tiền đã nhận, không gồm tiền mặt chưa thu và các khoản đã hoàn. Tổng cộng {bookings.filter((item) => isOver(item.status)).length} lịch hẹn đã kết thúc.</p>
    </div>
  )
}

const ProblemRow = ({ booking }: { booking: AdminBooking }) => (
  <div className="flex items-center justify-between gap-3 py-3">
    <div className="min-w-0">
      <p className="font-semibold">{booking.service}, {booking.customer}</p>
      <p className="text-sm text-muted">{formatAppointment(booking)}</p>
      <p className="text-sm font-medium text-danger">{attention(booking)}</p>
    </div>
    <Link to={`/admin/bookings/${encodeURIComponent(booking.id)}`} aria-label={`Xử lý ${booking.id}`} className={buttonClass('secondary', 'shrink-0')}>Xử lý<ChevronRight size={16} aria-hidden /></Link>
  </div>
)
