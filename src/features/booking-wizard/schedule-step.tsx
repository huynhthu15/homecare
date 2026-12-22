import type { UseQueryResult } from '@tanstack/react-query'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Field } from '@/components/ui/field'
import { addDays, dateKey, isDateKey, isPastSlot, relativeDay, weekday } from '@/lib/schedule'
import { slotsFor } from './draft'
import type { StepProps } from './step-props'

const QUICK_DAYS = 7

const shortDay = (key: string, index: number) => (index < 2 ? relativeDay(key) : weekday(key))

interface Props extends StepProps {
  availability: UseQueryResult<string[]>
}

export function ScheduleStep({ draft, catalogue, service, errors, update, availability }: Props) {
  const today = dateKey()
  const days = Array.from({ length: QUICK_DAYS }, (_, index) => addDays(today, index))
  const busy = availability.data ?? []
  const slots = slotsFor(service, catalogue)
  const technicians = catalogue.technicians
    .filter((item) => service && item.domains.includes(service.domain))
    .sort((a, b) => Number(busy.includes(a.name)) - Number(busy.includes(b.name)) || b.rating - a.rating)

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <ChoiceGroup legend="Ngày hẹn" className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {days.map((day, index) => (
            <Choice key={day} name="date" checked={draft.date === day} onChange={() => update({ date: day })} className="flex-col items-center !px-1 !py-2 text-center">
              <span className="text-xs text-muted">{shortDay(day, index)}</span>
              <span className="text-base font-bold">{Number(day.slice(8))}/{Number(day.slice(5, 7))}</span>
            </Choice>
          ))}
        </ChoiceGroup>
        <Field label="Hoặc chọn ngày khác" className="sm:max-w-60">
          {(control) => <input {...control} type="date" min={today} max={addDays(today, 365)} value={draft.date} onChange={(event) => update({ date: isDateKey(event.target.value) ? event.target.value : today })} />}
        </Field>
      </div>

      <ChoiceGroup legend="Khung giờ" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {slots.map((slot) => {
          const past = isPastSlot(draft.date, slot)
          return (
            <Choice key={slot} name="time" checked={draft.time === slot && !past} disabled={past} onChange={() => update({ time: slot })} className="items-center justify-center font-semibold">
              <span className={past ? 'line-through' : undefined}>{slot}</span>
              {past && <span className="sr-only"> đã qua</span>}
            </Choice>
          )
        })}
      </ChoiceGroup>
      {errors.time && <p role="alert" className="!mt-2 text-sm text-danger">{errors.time}</p>}

      <ChoiceGroup legend="Kỹ thuật viên" className="grid gap-3">
        {technicians.map((item) => {
          const taken = busy.includes(item.name)
          return (
            <Choice key={item.id} name="technician" checked={draft.technicianId === item.id && !taken} disabled={taken} onChange={() => update({ technicianId: item.id })} className="items-center justify-between gap-3 !p-4">
              <span>
                <span className="block text-base font-semibold">{item.name}</span>
                <span className="text-muted">{item.specialty}</span>
                <span className="mt-1 block text-muted">{item.jobs.toLocaleString('vi-VN')} lượt đã làm, cách {item.distance}</span>
              </span>
              <span className="shrink-0 font-semibold">{taken ? 'Đã có lịch' : `${item.rating}/5`}</span>
            </Choice>
          )
        })}
      </ChoiceGroup>
      <p role="status" className="!mt-2 text-sm text-muted">
        {availability.isFetching && 'Đang kiểm tra lịch trống…'}
        {availability.isError && 'Chưa kiểm tra được lịch trống. Hệ thống sẽ kiểm tra lại khi bạn xác nhận.'}
      </p>
      {errors.technician && <p role="alert" className="!mt-2 text-sm text-danger">{errors.technician}</p>}
    </div>
  )
}
