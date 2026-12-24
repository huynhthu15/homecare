import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { errorMessage } from '@/lib/api'
import { statusInfo } from '@/lib/booking-status'
import { dateKey, formatAppointment, midSentence, scheduledDay } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/visit-types'
import { nextStep } from './job-groups'
import { useSetJobStatus } from './technician-queries'

/** Steps cannot be taken back, so a second tap of an impatient thumb must not reach the next one. */
const SETTLE_MS = 1200

/** The one button that matters, within reach of the thumb on phones. */
export function StepActions({ job }: { job: TechnicianJob }) {
  const navigate = useNavigate()
  const setStatus = useSetJobStatus(job.id)
  const [settling, setSettling] = useState(false)
  const [asking, setAsking] = useState<'decline' | 'early' | null>(null)
  const next = nextStep(job.status)
  if (!next) return null

  const change = (status: string, done?: () => void) =>
    setStatus.mutate(status, {
      onSuccess: () => {
        setSettling(true)
        setTimeout(() => setSettling(false), SETTLE_MS)
        toast.success(status === 'Từ chối' ? 'Đã từ chối công việc' : `Đã cập nhật: ${statusInfo(status).label.toLowerCase()}`)
        setAsking(null)
        done?.()
      },
      onError: (error) => toast.error(errorMessage(error)),
    })
  const early = next.status === 'Đang di chuyển' && (scheduledDay(job) ?? '') > dateKey()

  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex gap-2 border-t border-line bg-surface p-3 md:static md:rounded-card md:border md:p-5 md:shadow-card">
      {job.status === 'Chờ nhận' && <Button variant="danger" className="h-14 shrink-0" onClick={() => setAsking('decline')}>Từ chối</Button>}
      <Button variant="cta" className="h-14 flex-1 !text-base" loading={setStatus.isPending} disabled={settling} onClick={() => (early ? setAsking('early') : change(next.status))}>
        {next.label}
      </Button>
      <ConfirmDialog
        open={asking === 'decline'}
        onOpenChange={() => setAsking(null)}
        title="Từ chối công việc này?"
        description="Khách hàng sẽ được báo để chọn kỹ thuật viên khác."
        confirm="Từ chối"
        loading={setStatus.isPending}
        onConfirm={() => change('Từ chối', () => navigate('/tech'))}
      />
      <ConfirmDialog
        open={asking === 'early'}
        onOpenChange={() => setAsking(null)}
        title={`Lịch này hẹn ${midSentence(formatAppointment(job))}. Đi ngay bây giờ?`}
        description="Khách sẽ thấy bạn đang trên đường, và không ai đổi hay hủy lịch được nữa."
        confirm="Đi ngay"
        cancel="Để sau"
        harmless
        loading={setStatus.isPending}
        onConfirm={() => change(next.status)}
      />
    </div>
  )
}
