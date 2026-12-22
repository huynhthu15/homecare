import { CalendarCheck, ChevronRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/badge'
import { cardClass } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { formatCurrency } from '@/lib/format'
import { formatAppointment } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/types'
import { groupJobs } from './job-groups'
import { useJobs } from './technician-queries'

export default function JobsPage() {
  return (
    <>
      <PageHeader title="Công việc" description="Mở một việc để gọi khách, chỉ đường và cập nhật tiến độ." />
      <Loaded queries={[useJobs()]}>{(jobs) => <JobList jobs={jobs} />}</Loaded>
    </>
  )
}

function JobList({ jobs }: { jobs: TechnicianJob[] }) {
  const { overdue, today, upcoming, finished } = groupJobs(jobs)
  const income = finished.filter((job) => job.status === 'Hoàn thành').reduce((sum, job) => sum + job.fee, 0)
  const stats = [
    ['Hôm nay', String(today.length)],
    ['Chờ nhận', String(jobs.filter((job) => job.status === 'Chờ nhận').length)],
    ['Giá trị đã xong', formatCurrency(income)],
  ]

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map(([label, value]) => (
          <div key={label} className={`${cardClass} p-3 sm:p-4`}>
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
            <dd className="mt-1 text-base font-bold tabular-nums sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <Group title="Quá hẹn" jobs={overdue} />
      <Group title="Hôm nay" jobs={today} empty />
      <Group title="Sắp tới" jobs={upcoming} />
      <Group title="Đã kết thúc" jobs={finished} />
    </div>
  )
}

function Group({ title, jobs, empty = false }: { title: string; jobs: TechnicianJob[]; empty?: boolean }) {
  if (jobs.length === 0 && !empty) return null
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {jobs.length === 0 && <EmptyState icon={CalendarCheck} title="Hôm nay chưa có việc" />}
      <ul className="space-y-3">
        {jobs.map((job) => (
          <li key={job.id}>
            <Link to={`/tech/jobs/${encodeURIComponent(job.id)}`} className={`${cardClass} flex items-center gap-3 p-4 transition-colors hover:border-primary`}>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{job.service}</span><StatusBadge status={job.status} /></span>
                <span className="mt-1 block text-sm">{formatAppointment(job)}, {job.customer}</span>
                <span className="mt-1 flex items-start gap-1.5 text-sm text-muted"><MapPin size={16} className="mt-0.5 shrink-0" aria-hidden />{job.address}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
