import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { slotText, slotsFor, timeError } from '@/features/booking-wizard/draft'
import { DayAndTime, TechnicianChoice } from '@/features/booking-wizard/schedule-picker'
import { useAvailability } from '@/lib/queries'
import { showFirstError } from '@/lib/show-first-error'
import { dateKey, scheduledDay, toScheduledAt } from '@/lib/schedule'
import type { Booking, BookingOptions, RepairOptions, TechnicianOption, VisitSlot } from '@/lib/types'

interface Props {
  booking: Booking
  technicians: TechnicianOption[]
  options: BookingOptions
  repair: RepairOptions
  submit: string
  loading: boolean
  /** The visit being moved does not stand in its own way; a warranty visit is a new one. */
  moving?: boolean
  children?: ReactNode
  onSubmit: (slot: VisitSlot) => void
}

const VN_OFFSET_MS = 7 * 3_600_000
const clockOf = (iso?: string | null) => (iso ? new Date(Date.parse(iso) + VN_OFFSET_MS).toISOString().slice(11, 16) : '')

/** Picks a day, a time and a technician for a visit that already exists or follows from one. */
export function VisitScheduler({ booking, technicians, options, repair, submit, loading, moving = false, children, onSubmit }: Props) {
  const today = dateKey()
  const day = scheduledDay(booking)
  const keep = moving && day && day >= today
  const standard = slotsFor(booking.domain, { options, repair })
  const usual = clockOf(booking.scheduledAt)
  // An urgent visit was booked for a time of its own.
  const slots = keep && !standard.includes(usual) ? [...standard, usual].sort() : standard

  const [date, setDate] = useState(keep ? day : today)
  const [time, setTime] = useState(keep ? usual : '')
  const [technicianId, setTechnicianId] = useState(technicians.find((item) => item.name === booking.technician)?.id ?? '')
  const [attempted, setAttempted] = useState(false)

  const scheduledAt = time ? toScheduledAt(date, time) : null
  const availability = useAvailability(scheduledAt, booking.serviceId, moving ? booking.id : undefined)
  const declinedBy = booking.status === 'Từ chối' && scheduledAt === booking.scheduledAt ? booking.technician : undefined
  const technician = technicians.find((item) => item.id === technicianId)
  const free = technician && technician.name !== declinedBy && !availability.data?.includes(technician.name)
  const unchanged = moving && scheduledAt === booking.scheduledAt && technician?.name === booking.technician && !declinedBy
  const errors = {
    time: timeError(date, time, slots) ?? (unchanged ? 'Đây là lịch hiện tại. Hãy chọn giờ hoặc người khác.' : undefined),
    technician: technician && free ? undefined : technician ? `${technician.name} không nhận được khung giờ này.` : 'Hãy chọn kỹ thuật viên.',
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault()
        setAttempted(true)
        if (!errors.time && !errors.technician && technician && scheduledAt) onSubmit({ scheduledAt, time: slotText(date, time), technician: technician.name })
        else showFirstError()
      }}
    >
      {children}
      <DayAndTime
        date={date}
        time={time}
        slots={slots}
        error={attempted ? errors.time : undefined}
        onChange={(changes) => {
          if (changes.date) setDate(changes.date)
          if (changes.time) setTime(changes.time)
        }}
      />
      <TechnicianChoice
        technicians={technicians}
        domain={booking.domain}
        selected={technicianId}
        availability={availability}
        declinedBy={declinedBy}
        error={attempted ? errors.technician : undefined}
        onSelect={setTechnicianId}
      />
      <Button type="submit" variant="cta" loading={loading} className="h-12 w-full !text-base sm:w-auto sm:min-w-56">{submit}</Button>
    </form>
  )
}
