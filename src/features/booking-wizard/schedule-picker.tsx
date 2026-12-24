import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Field } from '@/components/ui/field'
import { RatingValue } from '@/components/ui/rating'
import { addDays, dateKey, isDateKey, isPastSlot, relativeDay, weekday } from '@/lib/schedule'
import type { TechnicianOption } from '@/lib/types'

const QUICK_DAYS = 7
const shortDay = (key: string, index: number) => (index < 2 ? relativeDay(key) : weekday(key))

interface DayProps {
  date: string
  time: string
  slots: string[]
  error?: string
  onChange: (changes: { date?: string; time?: string }) => void
}

export function DayAndTime({ date, time, slots, error, onChange }: DayProps) {
  const today = dateKey()
  const days = Array.from({ length: QUICK_DAYS }, (_, index) => addDays(today, index))
  const full = slots.every((slot) => isPastSlot(date, slot))

  return (
    <>
      <div className="space-y-3">
        <ChoiceGroup legend="Ngày hẹn" className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {days.map((day, index) => (
            <Choice key={day} name="date" checked={date === day} onChange={() => onChange({ date: day })} className="flex-col items-center !px-1 !py-2 text-center">
              <span className="text-xs text-muted">{shortDay(day, index)}</span>
              <span className="text-base font-bold">{Number(day.slice(8))}/{Number(day.slice(5, 7))}</span>
            </Choice>
          ))}
        </ChoiceGroup>
        <OtherDay date={date} onChange={(next) => onChange({ date: next })} />
      </div>

      <ChoiceGroup legend="Khung giờ" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {slots.map((slot) => {
          const past = isPastSlot(date, slot)
          return (
            <Choice key={slot} name="time" checked={time === slot && !past} disabled={past} onChange={() => onChange({ time: slot })} className="items-center justify-center font-semibold">
              <span className={past ? 'line-through' : undefined}>{slot}</span>
              {past && <span className="sr-only"> đã qua</span>}
            </Choice>
          )
        })}
      </ChoiceGroup>
      {full && <p className="!mt-2 text-sm text-muted">Ngày này đã hết khung giờ. Hãy chọn ngày khác.</p>}
      {error && <p role="alert" className="!mt-2 text-sm text-danger">{error}</p>}
    </>
  )
}

/** Browsers report an empty or tiny year while a date is being typed, so only a whole date is passed on. */
function OtherDay({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const today = dateKey()
  const [typed, setTyped] = useState(date)
  const [shown, setShown] = useState(date)
  if (shown !== date) {
    // Follows a day picked elsewhere; the field itself stays in place, so typing is not interrupted.
    setShown(date)
    setTyped(date)
  }
  const complete = isDateKey(typed) && typed >= '1000'
  const commit = () => (complete ? typed !== date && onChange(typed) : setTyped(date))
  return (
    <Field label="Hoặc chọn ngày khác" className="sm:max-w-60">
      {(control) => (
        <input {...control} type="date" min={today} max={addDays(today, 365)} value={typed} onBlur={commit} onChange={(event) => {
          const next = event.target.value
          setTyped(next)
          if (isDateKey(next) && next >= '1000') onChange(next)
        }} />
      )}
    </Field>
  )
}

interface TechnicianProps {
  technicians: TechnicianOption[]
  domain: string | undefined
  selected: string
  availability: UseQueryResult<string[]>
  /** Someone who already turned this visit down, by name. */
  declinedBy?: string
  error?: string
  onSelect: (id: string) => void
}

export function TechnicianChoice({ technicians, domain, selected, availability, declinedBy, error, onSelect }: TechnicianProps) {
  const busy = availability.data ?? []
  const unavailable = (item: TechnicianOption) => (item.name === declinedBy ? 'Đã từ chối' : busy.includes(item.name) ? 'Không trống' : undefined)
  const list = technicians
    .filter((item) => domain && item.domains.includes(domain))
    .sort((a, b) => Number(Boolean(unavailable(a))) - Number(Boolean(unavailable(b))) || b.rating - a.rating)

  return (
    <>
      <ChoiceGroup legend="Kỹ thuật viên" className="grid gap-3">
        {list.map((item) => {
          const reason = unavailable(item)
          return (
            <Choice key={item.id} name="technician" checked={selected === item.id && !reason} disabled={Boolean(reason)} onChange={() => onSelect(item.id)} className="items-center justify-between gap-3 !p-4">
              <span>
                <span className="block text-base font-semibold">{item.name}</span>
                <span className="text-muted">{item.specialty}</span>
                <span className="mt-1 block text-muted">{item.jobs.toLocaleString('vi-VN')} lượt đã làm, cách {item.distance}</span>
              </span>
              <span className="shrink-0 font-semibold">{reason ?? <RatingValue value={item.rating} />}</span>
            </Choice>
          )
        })}
      </ChoiceGroup>
      {list.length === 0 && <p className="text-sm text-muted">Hiện chưa có kỹ thuật viên nhận loại dịch vụ này.</p>}
      <p role="status" className="!mt-2 text-sm text-muted">
        {availability.isFetching && 'Đang kiểm tra lịch trống…'}
        {availability.isError && 'Chưa kiểm tra được lịch trống. Hệ thống sẽ kiểm tra lại khi bạn xác nhận.'}
      </p>
      {error && <p role="alert" className="!mt-2 text-sm text-danger">{error}</p>}
    </>
  )
}
