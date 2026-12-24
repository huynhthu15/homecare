import { CalendarOff, ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { MonthCalendar, type DayMark } from '@/components/ui/month-calendar'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { isFinished } from '@/lib/booking-status'
import { formatClock } from '@/lib/format'
import { dateKey, isDateKey, relativeDay, scheduledDay } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/visit-types'
import { useJobs, useSetDayOff, useTechnicianProfile } from './technician-queries'

const shown = (job: TechnicianJob) => !['Đã hủy', 'Từ chối'].includes(job.status)

export default function SchedulePage() {
  return (
    <>
      <PageHeader title="Lịch" description="Đăng ký ngày nghỉ để khách không đặt được bạn vào ngày đó." />
      <Loaded queries={[useJobs(), useTechnicianProfile()]}>
        {(jobs, profile) => <Schedule jobs={jobs.filter(shown)} daysOff={profile.daysOff} />}
      </Loaded>
    </>
  )
}

function Schedule({ jobs, daysOff }: { jobs: TechnicianJob[]; daysOff: string[] }) {
  const [params, setParams] = useSearchParams()
  const asked = params.get('day') ?? ''
  const day = isDateKey(asked) ? asked : dateKey()

  const marks = new Map<string, DayMark>(daysOff.map((item) => [item, { count: 0, tone: 'off' }]))
  for (const job of jobs) {
    const key = scheduledDay(job)
    if (key) marks.set(key, { count: (marks.get(key)?.count ?? 0) + 1, tone: marks.get(key)?.tone ?? 'normal' })
  }
  const visits = jobs.filter((job) => scheduledDay(job) === day).sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''))

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card><MonthCalendar selected={day} onSelect={(next) => setParams({ day: next }, { replace: true })} marks={marks} unit="việc" /></Card>
      <Card title={relativeDay(day)}>
        {visits.length === 0 && <p className="text-sm text-muted">{daysOff.includes(day) ? 'Bạn nghỉ ngày này.' : 'Chưa có việc nào.'}</p>}
        <ul className="divide-y divide-line">
          {visits.map((job) => (
            <li key={job.id}>
              <Link to={`/tech/jobs/${encodeURIComponent(job.id)}`} className="flex items-center gap-3 rounded-control py-3 transition-colors hover:bg-subtle">
                <span className="w-12 shrink-0 font-semibold tabular-nums">{job.scheduledAt && formatClock(job.scheduledAt)}</span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">{job.service}</span><span className="block truncate text-sm text-muted">{job.address}</span><StatusBadge status={job.status} /></span>
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        {day >= dateKey() && !visits.some((job) => !isFinished(job.status)) && <DayOff key={day} day={day} off={daysOff.includes(day)} />}
      </Card>
    </div>
  )
}

function DayOff({ day, off }: { day: string; off: boolean }) {
  const set = useSetDayOff()
  return (
    <Button
      variant="secondary"
      className="mt-4 w-full"
      loading={set.isPending}
      onClick={() => set.mutate({ date: day, off: !off }, {
        onSuccess: () => toast.success(off ? 'Bạn đã nhận việc lại ngày này' : 'Đã đăng ký nghỉ'),
        onError: (error) => toast.error(errorMessage(error)),
      })}
    >
      <CalendarOff size={18} aria-hidden />{off ? 'Nhận việc lại ngày này' : 'Đăng ký nghỉ ngày này'}
    </Button>
  )
}
