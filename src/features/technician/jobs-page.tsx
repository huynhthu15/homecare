import { CalendarCheck, ChevronRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/badge'
import { cardClass } from '@/components/ui/card'
import { NowPanel } from '@/components/ui/now-panel'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { statusInfo } from '@/lib/booking-status'
import { formatCurrency } from '@/lib/format'
import { formatAppointment } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/types'
import { groupJobs } from './job-groups'
import { useJobs } from './technician-queries'

const jobLink = (job: TechnicianJob) => `/tech/jobs/${encodeURIComponent(job.id)}`

export default function JobsPage() {
  const jobs = useJobs()
  return (
    <>
      <PageHeader title="Công việc" description={jobs.data && summary(jobs.data)} />
      <Loaded queries={[jobs]}>{(list) => <JobList jobs={list} />}</Loaded>
    </>
  )
}

function summary(jobs: TechnicianJob[]) {
  const waiting = jobs.filter((job) => job.status === 'Chờ nhận').length
  return `${groupJobs(jobs).today.length} việc hôm nay, ${waiting} việc chờ nhận.`
}

function JobList({ jobs }: { jobs: TechnicianJob[] }) {
  const { overdue, today, upcoming, finished } = groupJobs(jobs)
  const current = today.find((job) => statusInfo(job.status).step >= 2)
  const income = finished.filter((job) => job.status === 'Hoàn thành').reduce((sum, job) => sum + job.fee, 0)

  return (
    <div className="space-y-8">
      {current && (
        <NowPanel
          title={current.service}
          detail={`${formatAppointment(current)}. ${current.customer}, ${current.address}`}
          cta="Mở công việc"
          to={jobLink(current)}
          step={statusInfo(current.status).step}
        />
      )}
      <Group title="Quá hẹn" jobs={overdue} />
      <Group title={current ? 'Việc khác hôm nay' : 'Hôm nay'} jobs={today.filter((job) => job !== current)} empty={!current} />
      <Group title="Sắp tới" jobs={upcoming} />
      <Group title="Đã kết thúc" jobs={finished} note={income > 0 ? `Đã hoàn thành ${formatCurrency(income)}` : undefined} />
    </div>
  )
}

function Group({ title, jobs, note, empty = false }: { title: string; jobs: TechnicianJob[]; note?: string; empty?: boolean }) {
  if (jobs.length === 0 && !empty) return null
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
      {jobs.length === 0 && <EmptyState icon={CalendarCheck} title="Hôm nay chưa có việc" />}
      {jobs.length > 0 && (
        <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
          {jobs.map((job) => (
            <li key={job.id}>
              <Link to={jobLink(job)} className="flex items-center gap-3 p-4 transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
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
      )}
    </section>
  )
}
