import { ArrowLeft, ShieldOff } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { useBookingOptions, useBookings, useRepairOptions, useRequestWarranty, useTechnicians } from '@/lib/queries'
import type { Booking, BookingOptions, RepairOptions, TechnicianOption } from '@/lib/types'
import { VisitScheduler } from './visit-scheduler'

const underWarranty = (booking?: Booking) => Boolean(booking?.warrantyUntil && Date.parse(booking.warrantyUntil) > Date.now())

export default function WarrantyPage() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to={`/bookings/${encodeURIComponent(id)}`} className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Lịch hẹn</Link>
      <PageHeader title="Yêu cầu bảo hành" description="Kỹ thuật viên đến kiểm tra lại, bạn không trả thêm tiền." />
      <Loaded queries={[useBookings(), useTechnicians(), useBookingOptions(), useRepairOptions()]}>
        {(bookings, technicians, options, repair) => {
          const booking = bookings.find((item) => item.id === id)
          return booking && underWarranty(booking)
            ? <WarrantyForm {...{ booking, technicians, options, repair }} />
            : <EmptyState icon={ShieldOff} title="Lịch hẹn này không còn bảo hành" action={<Link to="/bookings" className={buttonClass('primary')}>Xem lịch hẹn</Link>} />
        }}
      </Loaded>
    </>
  )
}

function WarrantyForm({ booking, technicians, options, repair }: { booking: Booking; technicians: TechnicianOption[]; options: BookingOptions; repair: RepairOptions }) {
  const navigate = useNavigate()
  const request = useRequestWarranty(booking.id)
  const [note, setNote] = useState('')

  return (
    <Card title={booking.service} className="max-w-3xl">
      <VisitScheduler
        booking={booking}
        technicians={technicians}
        options={options}
        repair={repair}
        submit="Gửi yêu cầu bảo hành"
        loading={request.isPending}
        onSubmit={(slot) => request.mutate({ ...slot, note }, {
          onSuccess: (visit) => {
            toast.success('Đã gửi yêu cầu bảo hành')
            navigate(`/bookings/${encodeURIComponent(visit.id)}`, { replace: true })
          },
          onError: (error) => toast.error(errorMessage(error)),
        })}
      >
        <Field label="Vấn đề gặp lại">
          {(control) => (
            <textarea {...control} className="control h-28 resize-y py-3" value={note} maxLength={500} required onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: vòi nước lại rỉ sau hai ngày" />
          )}
        </Field>
      </VisitScheduler>
    </Card>
  )
}
