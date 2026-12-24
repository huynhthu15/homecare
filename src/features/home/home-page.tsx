import { CalendarPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { NowPanel } from '@/components/ui/now-panel'
import { PageHeader } from '@/components/ui/page-header'
import { ColumnChart } from '@/components/ui/column-chart'
import { EmptyState, Loaded } from '@/components/ui/states'
import { BookingRow } from '@/features/bookings/booking-row'
import { upcomingBookings } from '@/lib/booking-status'
import { useBookings, useDevices, usePayments, useReminders } from '@/lib/queries'
import { formatCurrency } from '@/lib/format'
import { describeDue } from '@/lib/schedule'
import { monthlyTotals, settled } from '@/lib/spending'
import type { Booking, Device, Payment, Reminder } from '@/lib/types'
import { DeviceSummary } from './device-summary'
import { nextAction } from './next-action'
import { QuickBooking } from './quick-booking'

export default function HomePage() {
  return (
    <>
      <PageHeader title="Trang chủ" hidden />
      <Loaded queries={[useBookings(), useDevices(), useReminders(), usePayments()]}>
        {(bookings, devices, reminders, payments) => <Overview {...{ bookings, devices, reminders, payments }} />}
      </Loaded>
    </>
  )
}

interface OverviewProps {
  bookings: Booking[]
  devices: Device[]
  reminders: Reminder[]
  payments: Payment[]
}

function Overview({ bookings, devices, reminders, payments }: OverviewProps) {
  const { bookingId, ...action } = nextAction(bookings, reminders)
  const pending = reminders.filter((item) => item.status === 'pending').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4)

  return (
    <div className="space-y-4">
      <NowPanel {...action} />
      <QuickBooking />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-4">
          <UpcomingBookings bookings={upcomingBookings(bookings)} shownId={bookingId} />
          <Card title="Nhắc bảo trì" action={<Link to="/maintenance" className={buttonClass('ghost', '-my-2')}>Xem kế hoạch</Link>}>
            {pending.length === 0 && <p className="text-sm text-muted">Không có việc nào đang chờ.</p>}
            <ul className="divide-y divide-line">
              {pending.map((item) => <ReminderLine key={item.id} reminder={item} />)}
            </ul>
          </Card>
        </div>
        <div className="min-w-0 space-y-4">
          <DeviceSummary devices={devices} />
          <Card title="Chi tiêu theo tháng" action={<Link to="/spending" className={buttonClass('ghost', '-my-2')}>Chi tiết</Link>}>
            <ColumnChart columns={monthlyTotals(settled(payments))} format={formatCurrency} />
          </Card>
        </div>
      </div>
    </div>
  )
}

/** The booking already in the panel above is not repeated. */
function UpcomingBookings({ bookings, shownId }: { bookings: Booking[]; shownId?: string }) {
  const others = bookings.filter((item) => item.id !== shownId).slice(0, 4)
  return (
    <Card title="Lịch hẹn sắp tới" action={<Link to="/bookings" className={buttonClass('ghost', '-my-2')}>Xem tất cả</Link>}>
      {others.length > 0 && <ul className="divide-y divide-line">{others.map((item) => <li key={item.id}><BookingRow booking={item} /></li>)}</ul>}
      {others.length === 0 && bookings.length > 0 && <p className="text-sm text-muted">Ngoài lịch ở trên, bạn chưa có lịch hẹn nào khác.</p>}
      {bookings.length === 0 && (
        <EmptyState icon={CalendarPlus} title="Chưa có lịch hẹn" action={<Link to="/book" className={buttonClass('secondary')}>Đặt lịch</Link>} />
      )}
    </Card>
  )
}

function ReminderLine({ reminder }: { reminder: Reminder }) {
  const due = describeDue(reminder.dueDate)
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="font-semibold">{reminder.title}</p>
        <p className={`text-sm ${due.overdue ? 'text-danger' : 'text-muted'}`}>{due.label}</p>
      </div>
      <Link to={`/book?reminder=${encodeURIComponent(reminder.id)}`} aria-label={`Đặt lịch: ${reminder.title}`} className={buttonClass('ghost', 'shrink-0')}>Đặt lịch</Link>
    </li>
  )
}
