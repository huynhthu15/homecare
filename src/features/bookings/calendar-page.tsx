import { ArrowLeft, BellRing, CalendarPlus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { MonthCalendar, type DayMark } from '@/components/ui/month-calendar'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { useBookings, useReminders } from '@/lib/queries'
import { dateKey, isDateKey, relativeDay, scheduledDay } from '@/lib/schedule'
import type { Booking, Reminder } from '@/lib/types'
import { BookingRow } from './booking-row'

export default function CalendarPage() {
  return (
    <>
      <Link to="/bookings" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Lịch hẹn</Link>
      <PageHeader title="Lịch tháng" description="Lịch hẹn và việc bảo trì đến hạn trong cùng một chỗ." />
      <Loaded queries={[useBookings(), useReminders()]}>
        {(bookings, reminders) => (
          <Calendar bookings={bookings.filter((item) => item.status !== 'Đã hủy')} reminders={reminders.filter((item) => item.status === 'pending')} />
        )}
      </Loaded>
    </>
  )
}

function Calendar({ bookings, reminders }: { bookings: Booking[]; reminders: Reminder[] }) {
  const [params, setParams] = useSearchParams()
  const asked = params.get('day') ?? ''
  const day = isDateKey(asked) ? asked : dateKey()

  const marks = new Map<string, DayMark>()
  const add = (key: string | undefined, attention: boolean) => {
    if (!key) return
    const mark = marks.get(key)
    marks.set(key, { count: (mark?.count ?? 0) + 1, tone: attention || mark?.tone === 'attention' ? 'attention' : 'normal' })
  }
  bookings.forEach((item) => add(scheduledDay(item), false))
  reminders.forEach((item) => add(item.dueDate, true))

  const visits = bookings.filter((item) => scheduledDay(item) === day).sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''))
  const due = reminders.filter((item) => item.dueDate === day)

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card>
        <MonthCalendar selected={day} onSelect={(next) => setParams({ day: next }, { replace: true })} marks={marks} unit="việc" />
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <span className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-primary" />Lịch hẹn</span>
          <span className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-cta" />Có bảo trì đến hạn</span>
        </p>
      </Card>
      <Card title={relativeDay(day)}>
        <div aria-live="polite">
          {visits.length === 0 && due.length === 0 && <p className="text-sm text-muted">Không có việc nào trong ngày này.</p>}
          <ul className="divide-y divide-line">
            {visits.map((item) => <li key={item.id}><BookingRow booking={item} /></li>)}
            {due.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <span className="flex min-w-0 gap-2"><BellRing size={18} className="mt-0.5 shrink-0 text-muted" aria-hidden /><span className="font-semibold">{item.title}</span></span>
                <Link to={`/book?reminder=${encodeURIComponent(item.id)}`} aria-label={`Đặt lịch: ${item.title}`} className={buttonClass('ghost', 'shrink-0')}>Đặt lịch</Link>
              </li>
            ))}
          </ul>
        </div>
        {day >= dateKey() && <Link to="/book" className={buttonClass('secondary', 'mt-4 w-full')}><CalendarPlus size={18} aria-hidden />Đặt lịch mới</Link>}
      </Card>
    </div>
  )
}
