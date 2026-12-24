import { CalendarPlus, Check, Clock3, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClass } from '@/components/ui/button'
import { errorMessage } from '@/lib/api'
import { useCompleteReminder, usePostponeReminder, useRemoveReminder } from '@/lib/home-queries'
import { addDays, dateKey, describeDue } from '@/lib/schedule'
import type { Reminder } from '@/lib/types'

export function DueBadge({ reminder }: { reminder: Reminder }) {
  if (reminder.status === 'scheduled') return <Badge tone="info">Đã đặt lịch</Badge>
  const due = describeDue(reminder.dueDate)
  return <Badge tone={due.overdue ? 'danger' : due.soon ? 'warning' : 'neutral'}>{due.label}</Badge>
}

export const repeatText = (months?: number) => (months ? `Lặp lại mỗi ${months} tháng` : 'Làm một lần')

/** Once a reminder has a visit, the visit decides when it is done. */
export function ReminderActions({ reminder }: { reminder: Reminder }) {
  const complete = useCompleteReminder()
  const postpone = usePostponeReminder()
  const remove = useRemoveReminder()
  const onError = (error: unknown) => toast.error(errorMessage(error))

  if (reminder.status === 'scheduled') {
    return reminder.bookingId
      ? <Link to={`/bookings/${encodeURIComponent(reminder.bookingId)}`} className={buttonClass('ghost', '-ml-4')}>Xem lịch hẹn</Link>
      : null
  }

  const today = dateKey()
  const later = addDays(reminder.dueDate > today ? reminder.dueDate : today, 7)
  return (
    <div className="-ml-4 flex flex-wrap">
      <Link to={`/book?reminder=${encodeURIComponent(reminder.id)}`} aria-label={`Đặt lịch: ${reminder.title}`} className={buttonClass('ghost')}><CalendarPlus size={16} aria-hidden />Đặt lịch</Link>
      <Button variant="ghost" loading={complete.isPending} aria-label={`Đã làm xong: ${reminder.title}`} onClick={() => complete.mutate(reminder.id, {
        onSuccess: () => toast.success(reminder.repeatMonths ? `Đã xong. Sẽ nhắc lại sau ${reminder.repeatMonths} tháng.` : 'Đã đánh dấu hoàn tất'),
        onError,
      })}><Check size={16} aria-hidden />Đã làm xong</Button>
      <Button variant="ghost" loading={postpone.isPending} aria-label={`Hoãn 7 ngày: ${reminder.title}`} onClick={() => postpone.mutate({ id: reminder.id, dueDate: later }, {
        onSuccess: () => toast.success('Đã hoãn thêm 7 ngày'),
        onError,
      })}><Clock3 size={16} aria-hidden />Hoãn 7 ngày</Button>
      <Button variant="ghost" loading={remove.isPending} aria-label={`Xóa: ${reminder.title}`} onClick={() => remove.mutate(reminder.id, {
        onSuccess: () => toast.success('Đã xóa nhắc việc'),
        onError,
      })}><Trash2 size={16} aria-hidden />Xóa</Button>
    </div>
  )
}
