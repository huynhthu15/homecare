import { ArrowLeft, CalendarX } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { canChange, isPaid } from '@/lib/booking-status'
import { useBookingOptions, useBookings, useMoveBooking, useRepairOptions, useTechnicians } from '@/lib/queries'
import { formatAppointment, midSentence } from '@/lib/schedule'
import type { Booking } from '@/lib/types'
import { VisitScheduler } from './visit-scheduler'

export default function MoveBookingPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const move = useMoveBooking(id)
  const back = `/bookings/${encodeURIComponent(id)}`

  return (
    <>
      <Link to={back} className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Lịch hẹn</Link>
      <Loaded queries={[useBookings(), useTechnicians(), useBookingOptions(), useRepairOptions()]}>
        {(bookings, technicians, options, repair) => {
          const booking = bookings.find((item) => item.id === id)
          if (!booking || (!canChange(booking) && !move.isPending && !move.isSuccess)) {
            return (
              <>
                <PageHeader title="Đổi lịch" hidden />
                <EmptyState
                  icon={CalendarX}
                  title={booking ? 'Lịch hẹn này không đổi được nữa' : 'Không tìm thấy lịch hẹn'}
                  description={booking ? 'Kỹ thuật viên đã lên đường hoặc lịch hẹn đã kết thúc.' : undefined}
                  action={<Link to={booking ? back : '/bookings'} className={buttonClass('primary')}>Xem lịch hẹn</Link>}
                />
              </>
            )
          }
          return (
            <>
              <PageHeader title={booking.status === 'Từ chối' ? 'Chọn kỹ thuật viên khác' : 'Đổi lịch'} description={`${booking.service}, hẹn ${midSentence(formatAppointment(booking))}. ${note(booking)}`} />
              <Card className="max-w-3xl">
                <VisitScheduler
                  booking={booking}
                  technicians={technicians}
                  options={options}
                  repair={repair}
                  moving
                  submit="Lưu lịch mới"
                  loading={move.isPending}
                  onSubmit={(slot) => move.mutate(slot, {
                    onSuccess: (saved) => {
                      toast.success(saved.status === 'Chờ xác nhận thanh toán' ? 'Đã đổi lịch. Thanh toán để kỹ thuật viên nhận việc.' : 'Đã đổi lịch. Kỹ thuật viên sẽ xác nhận lại.')
                      navigate(back, { replace: true })
                    },
                    onError: (error) => toast.error(errorMessage(error)),
                  })}
                />
              </Card>
            </>
          )
        }}
      </Loaded>
    </>
  )
}

const note = (booking: Booking) =>
  [
    isPaid(booking) && !booking.cashDue ? 'Bạn không phải trả thêm tiền.' : 'Đổi lịch không mất phí.',
    booking.priority && booking.priority !== 'Tiêu chuẩn' && `Mức ${booking.priority.toLowerCase()} chỉ áp dụng cho giờ đã đặt ban đầu.`,
  ].filter(Boolean).join(' ')
