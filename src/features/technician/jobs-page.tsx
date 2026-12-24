import { CalendarCheck, ChevronRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/badge'
import { buttonClass } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { NowPanel } from '@/components/ui/now-panel'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { statusInfo } from '@/lib/booking-status'
import { formatAppointment } from '@/lib/schedule'
import { useNow } from '@/lib/use-now'
import type { TechnicianJob } from '@/lib/visit-types'
import { groupJobs } from './job-groups'
import { PriorityBadge } from './priority-badge'
import { useJobs } from './technician-queries'

const RECENT = 5
const jobLink = (job: TechnicianJob) => `/tech/jobs/${encodeURIComponent(job.id)}`

export default function JobsPage() {
  const jobs = useJobs()
  useNow()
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
  const isWaiting = (job: TechnicianJob) => job.status === 'Chờ nhận'
  const waiting = [...today, ...upcoming].filter(isWaiting)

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
      <Group title="Chờ bạn nhận" jobs={waiting} />
      <Group title={current ? 'Việc khác hôm nay' : 'Hôm nay'} jobs={today.filter((job) => job !== current && !isWaiting(job))} empty={today.length === 0} />
      <Group title="Sắp tới" jobs={upcoming.filter((job) => !isWaiting(job))} />
      <Group title="Đã kết thúc" jobs={finished.slice(0, RECENT)} link={finished.length > RECENT} />
    </div>
  )
}

function Group({ title, jobs, link = false, empty = false }: { title: string; jobs: TechnicianJob[]; link?: boolean; empty?: boolean }) {
  if (jobs.length === 0 && !empty) return null
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {link && <Link to="/tech/income" className={buttonClass('ghost', '-mr-4')}>Xem tất cả việc đã làm</Link>}
      </div>
      {jobs.length === 0 && <EmptyState icon={CalendarCheck} title="Hôm nay chưa có việc" />}
      {jobs.length > 0 && (
        <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
          {jobs.map((job) => (
            <li key={job.id}>
              <Link to={jobLink(job)} className="flex items-center gap-3 p-4 transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2"><span className="font-semibold">{job.service}</span><StatusBadge status={job.status} /><PriorityBadge job={job} /></span>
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
