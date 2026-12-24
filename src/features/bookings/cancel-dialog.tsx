import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Dialog } from '@/components/ui/dialog'
import { errorMessage } from '@/lib/api'
import { isPaid } from '@/lib/booking-status'
import { useCancelBooking } from '@/lib/queries'
import type { Booking } from '@/lib/types'

const reasons = ['Bận đột xuất', 'Muốn đổi dịch vụ khác', 'Đã tự xử lý được', 'Lý do khác']

interface Props {
  booking: Booking
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CancelDialog({ booking, open, onOpenChange }: Props) {
  const cancel = useCancelBooking(booking.id)
  const [reason, setReason] = useState(reasons[0]!)
  const refund = isPaid(booking) && !booking.cashDue

  const submit = () =>
    cancel.mutate(reason, {
      onSuccess: () => {
        toast.success(refund ? 'Đã hủy lịch và hoàn tiền' : 'Đã hủy lịch hẹn')
        onOpenChange(false)
      },
      onError: (error) => toast.error(errorMessage(error)),
    })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Hủy lịch hẹn này?"
      description={refund ? 'Bạn được hoàn lại toàn bộ số tiền đã trả. Hủy trước khi kỹ thuật viên lên đường thì không mất phí.' : 'Hủy trước khi kỹ thuật viên lên đường thì không mất phí.'}
    >
      <div className="space-y-5 p-4">
        <ChoiceGroup legend="Vì sao bạn hủy?" className="grid gap-2">
          {reasons.map((item) => (
            <Choice key={item} name="cancel-reason" checked={reason === item} onChange={() => setReason(item)} className="items-center font-medium">{item}</Choice>
          ))}
        </ChoiceGroup>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Giữ lịch</Button>
          <Button variant="danger" loading={cancel.isPending} onClick={submit}>Hủy lịch</Button>
        </div>
      </div>
    </Dialog>
  )
}
