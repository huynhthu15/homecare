import { ArrowRight, CalendarPlus, Refrigerator, Sparkles, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { Card, cardClass } from '@/components/ui/card'
import { HealthRing, healthLabel } from '@/components/ui/health-ring'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { BookingRow } from '@/features/bookings/booking-row'
import { upcomingBookings } from '@/lib/booking-status'
import { useBookings, useDevices, usePayments, useReminders } from '@/lib/queries'
import { describeDue } from '@/lib/schedule'
import { useSession } from '@/lib/session'
import type { Booking, Device, Payment, Reminder } from '@/lib/types'
import { nextAction } from './next-action'
import { monthlySpending } from './spending'
import { SpendingChart } from './spending-chart'

const shortcuts = [
  { to: '/book?service=cleaning-aircon', icon: Sparkles, title: 'Vệ sinh máy lạnh', detail: 'Làm sạch dàn lạnh, lưới lọc' },
  { to: '/book?service=repair-electric', icon: Wrench, title: 'Sửa chữa điện', detail: 'Ổ cắm, aptomat, đèn' },
  { to: '/book?service=appliance-maintenance', icon: Refrigerator, title: 'Bảo trì thiết bị', detail: 'Kiểm tra và vệ sinh định kỳ' },
]

export default function HomePage() {
  const name = useSession()?.name.split(' ').at(-1)
  return (
    <>
      <PageHeader title={`Chào ${name}`} description="Tình hình nhà bạn hôm nay." />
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
  const action = nextAction(bookings, reminders)
  const upcoming = upcomingBookings(bookings).slice(0, 4)
  const pending = reminders.filter((item) => item.status === 'pending').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4)

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section aria-label="Việc cần làm" className="flex flex-col justify-between gap-6 rounded-card bg-sky-950 p-6 text-white lg:col-span-2">
        <div>
          <p className="text-sm font-medium text-sky-200">Việc cần làm tiếp theo</p>
          <h2 className="mt-2 text-2xl font-bold leading-snug sm:text-3xl">{action.title}</h2>
          <p className="mt-2 text-sky-100">{action.detail}</p>
        </div>
        <Link to={action.to} className={buttonClass('cta', 'w-full sm:w-fit')}>{action.cta}<ArrowRight size={18} aria-hidden /></Link>
      </section>
      <HomeHealth devices={devices} />

      <section aria-label="Đặt nhanh" className="grid gap-3 sm:grid-cols-3 lg:col-span-3">
        {shortcuts.map(({ to, icon: Icon, title, detail }) => (
          <Link key={to} to={to} className={`${cardClass} flex items-center gap-3 p-4 transition-colors hover:border-primary`}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary"><Icon size={22} aria-hidden /></span>
            <span><span className="block font-semibold">{title}</span><span className="text-sm text-muted">{detail}</span></span>
          </Link>
        ))}
      </section>

      <Card title="Lịch hẹn sắp tới" className="lg:col-span-2" action={<Link to="/bookings" className={buttonClass('ghost', '-my-2')}>Xem tất cả</Link>}>
        {upcoming.length > 0 ? (
          <ul className="divide-y divide-line">{upcoming.map((item) => <li key={item.id}><BookingRow booking={item} /></li>)}</ul>
        ) : (
          <EmptyState icon={CalendarPlus} title="Chưa có lịch hẹn" action={<Link to="/book" className={buttonClass('cta')}>Đặt lịch đầu tiên</Link>} />
        )}
      </Card>

      <div className="space-y-4">
        <Card title="Chi tiêu sáu tháng"><SpendingChart months={monthlySpending(payments)} /></Card>
        <Card title="Nhắc bảo trì">
          {pending.length === 0 && <p className="text-sm text-muted">Không có việc nào đang chờ.</p>}
          <ul className="divide-y divide-line">
            {pending.map((item) => <ReminderLine key={item.id} reminder={item} />)}
          </ul>
        </Card>
      </div>
    </div>
  )
}

function ReminderLine({ reminder }: { reminder: Reminder }) {
  const due = describeDue(reminder.dueDate)
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{reminder.title}</p>
        <p className={`text-sm ${due.overdue ? 'text-danger' : 'text-muted'}`}>{due.label}</p>
      </div>
      <Link to={`/book?reminder=${encodeURIComponent(reminder.id)}`} aria-label={`Đặt lịch: ${reminder.title}`} className={buttonClass('ghost', 'shrink-0')}>Đặt lịch</Link>
    </li>
  )
}

function HomeHealth({ devices }: { devices: Device[] }) {
  if (devices.length === 0) {
    return (
      <Card title="Sức khỏe thiết bị">
        <EmptyState icon={Refrigerator} title="Chưa có thiết bị" action={<Link to="/devices" className={buttonClass('secondary')}>Thêm thiết bị</Link>} />
      </Card>
    )
  }
  const average = Math.round(devices.reduce((sum, item) => sum + item.health, 0) / devices.length)
  const weakest = [...devices].sort((a, b) => a.health - b.health)[0]
  return (
    <Card title="Sức khỏe thiết bị" action={<Link to="/devices" className={buttonClass('ghost', '-my-2')}>Chi tiết</Link>}>
      <div className="flex items-center gap-5">
        <HealthRing health={average} className="size-24" />
        <div>
          <p className="text-lg font-semibold">{healthLabel(average)}</p>
          <p className="text-sm text-muted">Trung bình của {devices.length} thiết bị</p>
        </div>
      </div>
      {weakest && weakest.health < 80 && (
        <p className="mt-4 rounded-control bg-warning-soft p-3 text-sm text-warning">{weakest.name} đang thấp nhất: {weakest.health}%</p>
      )}
    </Card>
  )
}
