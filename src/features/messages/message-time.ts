import { formatClock } from '@/lib/format'
import { dateKey, relativeDay } from '@/lib/schedule'

/** Only the clock for today, the day as well for older messages. */
export function messageTime(iso: string, now = new Date()) {
  const day = dateKey(new Date(iso))
  return day === dateKey(now) ? formatClock(iso) : `${relativeDay(day, now)}, ${formatClock(iso)}`
}
