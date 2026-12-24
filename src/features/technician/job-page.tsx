import { ArrowLeft, MapPinned, MessageCircle, Navigation, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/ui/badge'
import { Stars } from '@/components/ui/rating'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { statusInfo } from '@/lib/booking-status'
import { formatClock, formatCurrency } from '@/lib/format'
import { formatAppointment } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/visit-types'
import { JobChecklist } from './job-checklist'
import { PriorityBadge } from './priority-badge'
import { nextStep } from './job-groups'
import { useLocationSharing } from './location-sharing'
import { ReportForm } from './report-form'
import { useJobs, useSetJobStatus } from './technician-queries'

export default function JobPage() {
  const { id } = useParams()
  return (
    <>
      <Link to="/tech" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Công việc</Link>
      <Loaded queries={[useJobs()]}>
        {(jobs) => {
          const job = jobs.find((item) => item.id === id)
          return job ? <JobDetail job={job} /> : <EmptyState icon={MapPinned} title="Không tìm thấy công việc" />
        }}
      </Loaded>
    </>
  )
}

function JobDetail({ job }: { job: TechnicianJob }) {
  const { step } = statusInfo(job.status)
  const details = [
    ['Thiết bị', job.deviceName],
    ['Dịch vụ thêm', job.extras?.join(', ')],
    ['Giá trị công việc', job.warranty ? 'Bảo hành, không thu tiền' : formatCurrency(job.fee)],
  ].filter(([, value]) => value)

  return (
    <>
      <PageHeader title={job.service} description={`${formatAppointment(job)}. Mã ${job.bookingId || job.id}`} action={<div className="flex flex-wrap gap-2"><PriorityBadge job={job} /><StatusBadge status={job.status} /></div>} />
      <div className="space-y-4">
        <Card title={job.customer} description={job.address}>
          {job.note && <p className="mb-4 rounded-control bg-subtle p-3 text-sm [overflow-wrap:anywhere]">{job.note}</p>}
          <div className="grid grid-cols-2 gap-2">
            {job.phone && <a href={`tel:${job.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone size={18} aria-hidden />Gọi khách</a>}
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(job.address)}`} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
              <Navigation size={18} aria-hidden />Chỉ đường
            </a>
            {job.bookingId && step !== -1 && (
              <Link to={`/tech/messages/${encodeURIComponent(job.bookingId)}`} className={buttonClass('secondary', 'col-span-2')}><MessageCircle size={18} aria-hidden />Nhắn tin cho khách</Link>
            )}
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            {details.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="shrink-0 text-muted">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
          </dl>
        </Card>
        {job.review && (
          <Card title="Khách đánh giá">
            <Stars value={job.review.rating} />
            {job.review.comment && <p className="mt-2 [overflow-wrap:anywhere]">{job.review.comment}</p>}
          </Card>
        )}
        {job.cashDue && (
          <p className="rounded-card bg-warning-soft p-4 font-semibold text-warning">Thu {formatCurrency(job.cashDue)} tiền mặt của khách trước khi gửi báo cáo.</p>
        )}
        <StepActions job={job} />
        {(step === 2 || step === 3) && <SharingCard job={job} />}
        {step === 3 && <JobChecklist job={job} />}
        {step === 3 && <ReportForm job={job} />}
      </div>
    </>
  )
}

function StepActions({ job }: { job: TechnicianJob }) {
  const navigate = useNavigate()
  const setStatus = useSetJobStatus(job.id)
  const [declining, setDeclining] = useState(false)
  const next = nextStep(job.status)
  if (!next) return null

  const change = (status: string, done?: () => void) =>
    setStatus.mutate(status, {
      onSuccess: () => {
        toast.success(`Đã cập nhật: ${statusInfo(status).label.toLowerCase()}`)
        done?.()
      },
      onError: (error) => toast.error(errorMessage(error)),
    })

  return (
    <Card title="Bước tiếp theo">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="cta" className="h-14 flex-1 text-base" loading={setStatus.isPending} onClick={() => change(next.status)}>
          {next.label}
        </Button>
        {job.status === 'Chờ nhận' && <Button variant="danger" className="h-14" onClick={() => setDeclining(true)}>Từ chối</Button>}
      </div>
      <ConfirmDialog
        open={declining}
        onOpenChange={setDeclining}
        title="Từ chối công việc này?"
        description="Khách hàng sẽ được báo để chọn kỹ thuật viên khác."
        confirm="Từ chối"
        loading={setStatus.isPending}
        onConfirm={() => change('Từ chối', () => navigate('/tech'))}
      />
    </Card>
  )
}

function SharingCard({ job }: { job: TechnicianJob }) {
  const { jobId, lastSentAt, start, stop } = useLocationSharing()
  const sharing = jobId === job.id
  return (
    <Card title="Chia sẻ vị trí" description={sharing ? 'Khách đang xem được vị trí của bạn. Giữ ứng dụng mở để tiếp tục.' : 'Giúp khách biết bạn đang ở đâu.'}>
      <Button variant={sharing ? 'secondary' : 'primary'} className="w-full" aria-pressed={sharing} onClick={() => (sharing ? stop() : start(job.id))}>
        <MapPinned size={18} aria-hidden />{sharing ? 'Dừng chia sẻ' : 'Bật chia sẻ vị trí'}
      </Button>
      <p role="status" className="mt-2 text-sm text-muted">
        {sharing && (lastSentAt ? `Đã gửi lúc ${formatClock(lastSentAt)}` : 'Đang lấy vị trí…')}
      </p>
    </Card>
  )
}
