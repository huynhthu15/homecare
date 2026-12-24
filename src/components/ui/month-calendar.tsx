import clsx from 'clsx'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { dayName, monthName, monthOf, monthWeeks, shiftMonth, weekNames } from '@/lib/calendar'
import { dateKey, formatDateKey } from '@/lib/schedule'
import { Button, iconButtonClass } from './button'

export interface DayMark {
  count: number
  tone?: 'normal' | 'attention' | 'off'
}

interface Props {
  selected: string
  onSelect: (day: string) => void
  marks: Map<string, DayMark>
  /** What the marks count, for screen readers: "việc". */
  unit: string
}

const dots = { normal: 'bg-primary', attention: 'bg-cta', off: 'bg-muted' }

/** One month at a time; the selected day decides which month is shown. */
export function MonthCalendar({ selected, onSelect, marks, unit }: Props) {
  const month = monthOf(selected)
  const today = dateKey()
  const move = (by: number) => {
    const next = shiftMonth(month, by)
    onSelect(monthOf(today) === next ? today : `${next}-01`)
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-1">
        <h2 aria-live="polite" className="mr-auto text-lg font-semibold">{monthName(month)}</h2>
        {selected !== today && <Button variant="ghost" onClick={() => onSelect(today)}>Hôm nay</Button>}
        <button type="button" className={iconButtonClass} aria-label="Tháng trước" onClick={() => move(-1)}><ChevronLeft size={20} /></button>
        <button type="button" className={iconButtonClass} aria-label="Tháng sau" onClick={() => move(1)}><ChevronRight size={20} /></button>
      </div>
      <div aria-hidden className="grid grid-cols-7 text-center text-xs font-semibold text-muted">
        {weekNames.map((name) => <span key={name} className="py-2">{name}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {monthWeeks(month).flat().map((day) => {
          const mark = marks.get(day)
          const outside = monthOf(day) !== month
          const label = [
            `${dayName(day)} ${formatDateKey(day)}`, day === today && 'hôm nay', mark?.tone === 'off' && 'nghỉ', mark && mark.count > 0 && `${mark.count} ${unit}`,
          ].filter(Boolean).join(', ')
          return (
            <button
              key={day}
              type="button"
              aria-pressed={day === selected}
              aria-label={label}
              onClick={() => onSelect(day)}
              className={clsx(
                'flex h-12 flex-col items-center justify-center rounded-control border text-sm font-semibold tabular-nums transition-colors sm:h-14',
                day === selected ? 'border-primary bg-primary text-primary-ink' : 'border-transparent hover:bg-subtle',
                day !== selected && day === today && 'border-primary text-primary',
                day !== selected && outside && 'text-muted',
              )}
            >
              {Number(day.slice(8))}
              <span className="mt-1 flex h-1.5 gap-0.5">
                {mark?.tone === 'off' && <span className={clsx('h-1.5 w-4 rounded-full', day === selected ? 'bg-primary-ink' : dots.off)} />}
                {mark && Array.from({ length: Math.min(mark.count, 3) }, (_, index) => (
                  <span key={index} className={clsx('size-1.5 rounded-full', day === selected ? 'bg-primary-ink' : dots[mark.tone === 'attention' ? 'attention' : 'normal'])} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
