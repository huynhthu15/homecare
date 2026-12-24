import { Download, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarList } from '@/components/ui/bar-list'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ColumnChart } from '@/components/ui/column-chart'
import { PageHeader } from '@/components/ui/page-header'
import { RatingValue } from '@/components/ui/rating'
import { EmptyState, Loaded } from '@/components/ui/states'
import { downloadCsv } from '@/lib/csv'
import { formatCurrency, formatDateTime, formatDay } from '@/lib/format'
import { dateKey } from '@/lib/schedule'
import { monthlyTotals, totalsBy } from '@/lib/spending'
import type { TechnicianJob } from '@/lib/visit-types'
import { useJobs } from './technician-queries'

const PAGE = 10

export default function IncomePage() {
  return (
    <>
      <PageHeader title="Thu nhập" description="Tính theo giá trị các công việc đã hoàn thành." />
      <Loaded queries={[useJobs()]}>{(jobs) => <Income jobs={jobs.filter((job) => job.status === 'Hoàn thành')} />}</Loaded>
    </>
  )
}

function Income({ jobs }: { jobs: TechnicianJob[] }) {
  const [shown, setShown] = useState(PAGE)
  const done = jobs
    .map((job) => ({ ...job, amount: job.fee, createdAt: job.completedAt ?? job.scheduledAt ?? '' }))
    .filter((job) => job.createdAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (done.length === 0) return <Card><EmptyState icon={Wallet} title="Chưa có công việc nào hoàn thành" /></Card>

  const save = () =>
    downloadCsv(`homecare-viec-da-lam-${dateKey()}`, [
      ['Hoàn thành lúc', 'Mã', 'Dịch vụ', 'Khách hàng', 'Giá trị'],
      ...done.map((job) => [formatDateTime(job.createdAt), job.bookingId ?? job.id, job.service, job.customer, job.amount]),
    ])

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card title="Theo tháng"><ColumnChart columns={monthlyTotals(done)} format={formatCurrency} /></Card>
        <Card title="Theo dịch vụ" description="Năm dịch vụ nhiều nhất từ trước tới nay"><BarList bars={totalsBy(done, (job) => job.service).slice(0, 5)} format={formatCurrency} /></Card>
      </div>
      <Card title="Việc đã làm" description={`${done.length} công việc`} action={<Button variant="ghost" className="-my-2" onClick={save}><Download size={18} aria-hidden />Tải CSV</Button>}>
        <ul className="divide-y divide-line">
          {done.slice(0, shown).map((job) => (
            <li key={job.id}>
              <Link to={`/tech/jobs/${encodeURIComponent(job.id)}`} className="flex items-center justify-between gap-3 rounded-control py-3 text-sm transition-colors hover:bg-subtle">
                <span className="min-w-0">
                  <span className="block font-semibold">{job.service}</span>
                  <span className="text-muted">{formatDay(job.createdAt)}, {job.customer}</span>
                  {job.review && <RatingValue value={job.review.rating} className="ml-3" />}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{job.warranty ? 'Bảo hành' : formatCurrency(job.amount)}</span>
              </Link>
            </li>
          ))}
        </ul>
        {done.length > shown && <Button variant="secondary" className="mt-3 w-full" onClick={() => setShown(shown + PAGE)}>Xem thêm</Button>}
      </Card>
    </div>
  )
}
