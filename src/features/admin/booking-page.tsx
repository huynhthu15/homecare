import { ArrowLeft, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { PageHeader } from '@/components/ui/page-header'
import { Stars } from '@/components/ui/rating'
import { EmptyState, Loaded } from '@/components/ui/states'
import { LiveLocation } from '@/features/bookings/live-location'
import { ReportCard } from '@/features/bookings/report-card'
import { VisitScheduler } from '@/features/bookings/visit-scheduler'
import { ApiError, errorMessage } from '@/lib/api'
import { canChange } from '@/lib/booking-status'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { useBookingOptions, useRepairOptions, useTechnicians } from '@/lib/queries'
import { formatAppointment } from '@/lib/schedule'
import type { Tracking } from '@/lib/visit-types'
import { useAdminBooking, useCancelAny, useMoveAny, type AdminBooking } from './admin-queries'
import { AdminStatus } from './admin-status'
import { attention } from './attention'

export default function AdminBookingPage() {
  const { id = '' } = useParams()
  const query = useAdminBooking(id)
  const list = (useLocation().state as { list?: string } | null)?.list ?? ''
  return (
    <>
      <Link to={`/admin/bookings${list}`} className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Lịch hẹn</Link>
      {query.error instanceof ApiError && query.error.status === 404
        ? <><PageHeader title="Lịch hẹn" hidden /><EmptyState icon={SearchX} title="Không tìm thấy lịch hẹn" /></>
        : <Loaded queries={[query]}>{(tracking) => <Detail key={id} tracking={tracking} />}</Loaded>}
    </>
  )
}

function Detail({ tracking }: { tracking: Tracking<AdminBooking> }) {
  const { booking, job, technician, location, report, review } = tracking
  const problem = attention(booking)
  const rows = [
    ['Khách hàng', booking.customer],
    ['Điện thoại', booking.phone],
    ['Địa chỉ', booking.address],
    ['Kỹ thuật viên', technician && `${technician.name}, ${technician.phone}`],
    ['Thiết bị', booking.deviceName],
    ['Mức độ', booking.priority],
    ['Ghi chú', booking.note],
    ['Giá trị', booking.source === 'warranty' ? 'Bảo hành, không thu tiền' : formatCurrency(booking.amount)],
    ['Thanh toán', booking.payment ? `${booking.payment.status}, ${formatCurrency(booking.payment.amount)} qua ${booking.payment.method}` : booking.amount > 0 && 'Chưa thanh toán'],
    ['Lý do hủy', booking.cancelReason && `${booking.cancelReason} (${booking.cancelledBy === 'admin' ? 'HomeCare hủy' : 'khách hủy'})`],
  ].filter(([, value]) => value)

  return (
    <>
      <PageHeader title={booking.service} description={`${booking.id}, hẹn ${formatAppointment(booking)}`} action={<AdminStatus status={booking.status} />} />
      {problem && <p role="status" className="mb-4 rounded-control bg-danger-soft p-4 text-sm font-medium text-danger">{problem}.</p>}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          {canChange(booking) && <Handle booking={booking} />}
          <LiveLocation location={location} booking={booking} />
          {report && <ReportCard report={report} />}
          {review && <Card title="Khách đánh giá"><Stars value={review.rating} />{review.comment && <p className="mt-2">{review.comment}</p>}</Card>}
        </div>
        <div className="min-w-0 space-y-4">
          <Card title="Thông tin">
            <dl className="space-y-3 text-sm">
              {rows.map(([label, value]) => <div key={String(label)}><dt className="text-muted">{label}</dt><dd className="font-medium [overflow-wrap:anywhere]">{value}</dd></div>)}
            </dl>
          </Card>
          <Card title="Diễn biến" >
            <ol className="space-y-3 text-sm">
              <li><span className="block font-medium">Khách đặt lịch</span><span className="text-muted">{formatDateTime(booking.createdAt)}</span></li>
              {(job?.history ?? []).map((item) => <li key={`${item.status}-${item.at}`}><span className="block font-medium">{item.status}</span><span className="text-muted">{formatDateTime(item.at)}</span></li>)}
            </ol>
          </Card>
        </div>
      </div>
    </>
  )
}

/** Hands the visit to someone else, moves it or calls it off on the customer's behalf. */
function Handle({ booking }: { booking: AdminBooking }) {
  const move = useMoveAny(booking.id)
  const cancel = useCancelAny(booking.id)
  const [cancelling, setCancelling] = useState(false)
  const onError = (error: unknown) => toast.error(errorMessage(error))

  return (
    <Card title="Điều phối" description="Đổi giờ hoặc giao cho người khác. Khách không phải trả thêm.">
      <Loaded queries={[useTechnicians(), useBookingOptions(), useRepairOptions()]}>
        {(technicians, options, repair) => (
          <VisitScheduler
            key={`${booking.scheduledAt}-${booking.technician}-${booking.status}`}
            booking={booking}
            technicians={technicians}
            options={options}
            repair={repair}
            moving
            submit="Lưu điều phối"
            loading={move.isPending}
            onSubmit={(slot) => move.mutate(slot, { onSuccess: (saved) => toast.success(saved.status === 'Chờ xác nhận thanh toán' ? 'Đã đổi lịch. Kỹ thuật viên nhận việc sau khi khách thanh toán.' : `Đã giao cho ${slot.technician}`), onError })}
          />
        )}
      </Loaded>
      <Button variant="danger" className="mt-4" onClick={() => setCancelling(true)}>Hủy lịch hẹn</Button>
      <ConfirmDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title="Hủy lịch hẹn này?"
        description="Khách được hoàn toàn bộ tiền đã trả online và thấy lịch hẹn đã hủy."
        confirm="Hủy lịch"
        loading={cancel.isPending}
        onConfirm={() => cancel.mutate('HomeCare hủy theo yêu cầu', {
          onSuccess: () => {
            toast.success('Đã hủy lịch hẹn')
            setCancelling(false)
          },
          onError,
        })}
      />
    </Card>
  )
}
