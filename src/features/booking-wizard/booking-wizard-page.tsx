import { BellRing, CalendarCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import {
  useBookingOptions, useDevices, useProfile, useReminders, useRepairOptions, useServices, useTechnicians,
} from '@/lib/queries'
import { useSession } from '@/lib/session'
import type { Reminder } from '@/lib/types'
import { bookedKey, draftKey, originOf } from './draft'
import { Wizard } from './wizard'

export default function BookingWizardPage() {
  const [params, setParams] = useSearchParams()
  const key = draftKey(useSession()?.id)
  // Decided when the page opens: confirming a booking must not swap the page under the customer.
  const [booked, setBooked] = useState(() => (params.has('step') && !sessionStorage.getItem(key) ? sessionStorage.getItem(bookedKey(key)) : null))
  // Back and reload keep the message; following a link means a new wish.
  const arrival = useNavigationType()
  if (booked && arrival !== 'POP') setBooked(null)
  if (booked) {
    const startOver = () => {
      sessionStorage.removeItem(bookedKey(key))
      setParams({}, { replace: true })
      setBooked(null)
    }
    return (
      <>
        <PageHeader title="Đặt lịch" />
        <EmptyState
          icon={CalendarCheck}
          title="Lịch này đã được đặt"
          action={<div className="flex flex-wrap justify-center gap-2"><Link to="/bookings" className={buttonClass('primary')}>Xem các lịch hẹn</Link><Button variant="secondary" onClick={startOver}>Đặt lịch khác</Button></div>}
        />
      </>
    )
  }
  return <NewBooking />
}

function NewBooking() {
  const [params] = useSearchParams()
  return (
    <>
      <PageHeader title="Đặt lịch" description="Giá hiển thị trong suốt quá trình, bạn chỉ xác nhận ở bước cuối." />
      <Loaded
        queries={[useServices(), useBookingOptions(), useRepairOptions(), useTechnicians(), useProfile(), useDevices(), useReminders()]}
      >
        {(services, options, repair, technicians, profile, devices, reminders) => {
          return (
            // A new key starts over when quick search picks another service while this page is open.
            <CheckReminder key={originOf(params)} reminder={reminders.find((item) => item.id === params.get('reminder'))}>
              <Wizard
                catalogue={{ services, options, repair, technicians }}
                address={profile.address ?? ''}
                devices={devices}
                reminders={reminders}
              />
            </CheckReminder>
          )
        }}
      </Loaded>
    </>
  )
}

/** Decided when the page opens: confirming the booking changes the reminder while the wizard is still shown. */
function CheckReminder({ reminder, children }: { reminder?: Reminder; children: ReactNode }) {
  const [open] = useState(!reminder || reminder.status === 'pending')
  return open || !reminder ? children : <AlreadyHandled reminder={reminder} />
}

/** Reached with the Back button after booking, or from an old link. */
function AlreadyHandled({ reminder }: { reminder: Reminder }) {
  const booked = reminder.status === 'scheduled' && reminder.bookingId
  return (
    <EmptyState
      icon={BellRing}
      title={booked ? `${reminder.title} đã được đặt lịch` : `${reminder.title} đã làm xong`}
      action={
        <Link to={booked ? `/bookings/${encodeURIComponent(reminder.bookingId!)}` : '/maintenance'} className={buttonClass('primary')}>
          {booked ? 'Xem lịch hẹn' : 'Xem kế hoạch bảo trì'}
        </Link>
      }
    />
  )
}
