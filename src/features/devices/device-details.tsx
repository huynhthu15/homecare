import { CalendarPlus, Check, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClass } from '@/components/ui/button'
import { HealthRing, healthLabel } from '@/components/ui/health-ring'
import { errorMessage } from '@/lib/api'
import { useCompleteReminder } from '@/lib/queries'
import { describeDue } from '@/lib/schedule'
import type { Device, Reminder } from '@/lib/types'
import { DeviceForm } from './device-form'
import { ReminderForm } from './reminder-form'

export function DeviceDetails({ device, reminders }: { device: Device; reminders: Reminder[] }) {
  const [editing, setEditing] = useState(false)
  if (editing) return <DeviceForm device={device} onDone={() => setEditing(false)} />

  const rows = [
    ['Loại', device.type],
    ['Thương hiệu', device.brand],
    ['Bảo trì gần nhất', device.lastService],
    ['Bảo hành', device.warranty],
  ].filter(([, value]) => value)

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center gap-4">
        <HealthRing health={device.health} className="size-20" />
        <div>
          <p className="text-lg font-semibold">{healthLabel(device.health)}</p>
          <p className="text-muted">{device.status}</p>
        </div>
      </div>
      {rows.length > 0 && (
        <dl className="grid grid-cols-2 gap-4 text-sm">
          {rows.map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
        </dl>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={16} aria-hidden />Sửa</Button>
        <Link to={`/book?device=${encodeURIComponent(device.id)}`} className={buttonClass('cta')}><CalendarPlus size={18} aria-hidden />Đặt bảo trì</Link>
      </div>
      <section>
        <h3 className="font-semibold">Nhắc việc</h3>
        {reminders.length === 0 && <p className="mt-1 text-sm text-muted">Chưa có nhắc việc nào.</p>}
        <ul className="divide-y divide-line">
          {reminders.map((item) => <ReminderItem key={item.id} reminder={item} />)}
        </ul>
        <ReminderForm device={device} />
      </section>
    </div>
  )
}

function ReminderItem({ reminder }: { reminder: Reminder }) {
  const complete = useCompleteReminder()
  const due = describeDue(reminder.dueDate)
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{reminder.title}</p>
          {reminder.note && <p className="mt-0.5 text-sm text-muted">{reminder.note}</p>}
        </div>
        {reminder.status === 'scheduled'
          ? <Badge tone="info">Đã đặt lịch</Badge>
          : <Badge tone={due.overdue ? 'danger' : due.soon ? 'warning' : 'neutral'}>{due.label}</Badge>}
      </div>
      <div className="mt-2 flex gap-2">
        {reminder.status === 'pending' && (
          <Link to={`/book?reminder=${encodeURIComponent(reminder.id)}`} className={buttonClass('ghost')}>Đặt lịch</Link>
        )}
        {reminder.bookingId && <Link to={`/bookings/${encodeURIComponent(reminder.bookingId)}`} className={buttonClass('ghost')}>Xem lịch hẹn</Link>}
        <Button
          variant="ghost"
          loading={complete.isPending}
          onClick={() => complete.mutate(reminder.id, {
            onSuccess: () => toast.success('Đã đánh dấu hoàn tất'),
            onError: (error) => toast.error(errorMessage(error)),
          })}
        >
          <Check size={16} aria-hidden />Đã làm xong
        </Button>
      </div>
    </li>
  )
}
