import { ArrowLeft, ChartColumn, Download } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarList } from '@/components/ui/bar-list'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { ColumnChart } from '@/components/ui/column-chart'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { downloadCsv } from '@/lib/csv'
import { formatCurrency, formatDateTime, formatDay } from '@/lib/format'
import { useBookings, usePayments } from '@/lib/queries'
import { dateKey } from '@/lib/schedule'
import { groupName, monthlyTotals, settled, totalsBy } from '@/lib/spending'
import type { Booking, Payment } from '@/lib/types'

export default function SpendingPage() {
  return (
    <>
      <Link to="/payments" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Thanh toán</Link>
      <PageHeader title="Chi tiêu" />
      <Loaded queries={[usePayments(), useBookings()]}>{(payments, bookings) => <Report payments={payments} bookings={bookings} />}</Loaded>
    </>
  )
}

function Report({ payments, bookings }: { payments: Payment[]; bookings: Booking[] }) {
  const [months, setMonths] = useState(6)
  const columns = monthlyTotals(settled(payments), months)
  const first = columns[0]?.key ?? ''
  const inRange = settled(payments).filter((item) => dateKey(new Date(item.createdAt)) >= first).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const total = inRange.reduce((sum, item) => sum + item.amount, 0)
  const domainOf = (item: Payment) => groupName(bookings.find((booking) => booking.id === item.bookingId)?.domain)

  if (settled(payments).length === 0) {
    return <Card><EmptyState icon={ChartColumn} title="Chưa có khoản chi nào" description="Thống kê hiện ở đây sau lần thanh toán đầu tiên." action={<Link to="/book" className={buttonClass('primary')}>Đặt lịch</Link>} /></Card>
  }

  const save = () =>
    downloadCsv(`homecare-chi-tieu-${dateKey()}`, [
      ['Ngày', 'Dịch vụ', 'Nhóm', 'Phương thức', 'Mã giao dịch', 'Số tiền'],
      ...inRange.map((item) => [formatDateTime(item.createdAt), item.service, domainOf(item), item.gateway || item.method, item.id, item.amount]),
    ])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ChoiceGroup legend="Khoảng thời gian" className="flex gap-2">
          {[6, 12].map((item) => (
            <Choice key={item} name="months" checked={months === item} onChange={() => setMonths(item)} className="items-center !px-4 !py-2 font-semibold">{item} tháng</Choice>
          ))}
        </ChoiceGroup>
        <Button variant="secondary" onClick={save} disabled={inRange.length === 0}><Download size={18} aria-hidden />Tải file Excel (CSV)</Button>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Theo tháng"><ColumnChart key={months} columns={columns} format={formatCurrency} /></Card>
        <Card title="Theo nhóm dịch vụ" description={`Tổng ${formatCurrency(total)} cho ${inRange.length} lần`}>
          <BarList bars={totalsBy(inRange, domainOf)} format={formatCurrency} />
        </Card>
      </div>
      <Card title="Các khoản chi">
        {inRange.length === 0 && <p className="text-sm text-muted">Không có khoản nào trong khoảng này.</p>}
        <ul className="divide-y divide-line">
          {inRange.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span className="min-w-0"><span className="block font-semibold">{item.service}</span><span className="text-muted">{formatDay(item.createdAt)}, {item.gateway || item.method}</span></span>
              <span className="shrink-0 font-semibold tabular-nums">{formatCurrency(item.amount)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
