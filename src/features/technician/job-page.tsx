import { ArrowLeft, ArrowRight, MapPinned, Navigation, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/ui/badge'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { statusInfo } from '@/lib/booking-status'
import { formatClock, formatCurrency } from '@/lib/format'
import { formatAppointment } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/types'
import { JobChecklist } from './job-checklist'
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
  return (
    <>
      <PageHeader title={job.service} description={`${formatAppointment(job)}. Mã ${job.id}`} action={<StatusBadge status={job.status} />} />
      <div className="space-y-4">
        <Card title={job.customer} description={job.address}>
          {job.note && <p className="mb-4 rounded-control bg-subtle p-3 text-sm">{job.note}</p>}
          <div className="grid grid-cols-2 gap-2">
            {job.phone && <a href={`tel:${job.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone size={18} aria-hidden />Gọi khách</a>}
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(job.address)}`} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
              <Navigation size={18} aria-hidden />Chỉ đường
            </a>
          </div>
          <p className="mt-4 flex justify-between text-sm"><span className="text-muted">Giá trị công việc</span><span className="font-semibold">{formatCurrency(job.fee)}</span></p>
        </Card>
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
          {next.label}<ArrowRight size={20} aria-hidden />
        </Button>
        {job.status === 'Chờ nhận' && <Button variant="danger" className="h-14" onClick={() => setDeclining(true)}>Từ chối</Button>}
      </div>
      <Dialog open={declining} onOpenChange={setDeclining} title="Từ chối công việc này?" description="Khách hàng sẽ được báo để chọn kỹ thuật viên khác.">
        <div className="grid grid-cols-2 gap-2 p-4">
          <Button variant="secondary" onClick={() => setDeclining(false)}>Giữ lại</Button>
          <Button variant="danger" loading={setStatus.isPending} onClick={() => change('Từ chối', () => navigate('/tech'))}>Từ chối</Button>
        </div>
      </Dialog>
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
