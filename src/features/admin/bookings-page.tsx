import { Download, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { Table } from '@/components/ui/table'
import { isOver } from '@/lib/booking-status'
import { downloadCsv } from '@/lib/csv'
import { formatCurrency, formatDateTime, matchesText } from '@/lib/format'
import { dateKey, formatAppointment } from '@/lib/schedule'
import { useAdminBookings, type AdminBooking } from './admin-queries'
import { AdminStatus, adminLabel } from './admin-status'
import { attention, isToday, isWaiting } from './attention'

const views: { id: string; label: string; includes: (item: AdminBooking) => boolean }[] = [
  { id: 'attention', label: 'Cần xử lý', includes: (item) => Boolean(attention(item)) },
  { id: 'today', label: 'Hôm nay', includes: (item) => isToday(item) },
  { id: 'waiting', label: 'Chờ nhận việc', includes: (item) => isWaiting(item) },
  { id: 'active', label: 'Chưa xong', includes: (item) => !isOver(item.status) },
  { id: 'finished', label: 'Đã kết thúc', includes: (item) => isOver(item.status) },
  { id: 'all', label: 'Tất cả', includes: () => true },
]
const PAGE = 20

export default function AdminBookingsPage() {
  return (
    <>
      <PageHeader title="Lịch hẹn" />
      <Loaded queries={[useAdminBookings()]}>{(bookings) => <Bookings bookings={bookings} />}</Loaded>
    </>
  )
}

function Bookings({ bookings }: { bookings: AdminBooking[] }) {
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState(params.get('q') ?? '')
  const [shown, setShown] = useState(PAGE)
  const view = views.find((item) => item.id === params.get('view')) ?? views.find((item) => item.id === 'active')!
  const upcoming = view.id === 'active' || view.id === 'waiting' || view.id === 'attention' || view.id === 'today'
  const rows = bookings
    .filter((item) => view.includes(item) && matchesText(`${item.id} ${item.service} ${item.customer} ${item.phone} ${item.technician ?? ''}`, keyword))
    .sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? '') * (upcoming ? 1 : -1))

  // Kept in the address, so coming back from a booking finds the same list.
  const update = (key: string, value: string) =>
    setParams((current) => {
      if (value) current.set(key, value)
      else current.delete(key)
      return current
    }, { replace: true, preventScrollReset: true })

  const save = () =>
    downloadCsv(`homecare-lich-hen-${dateKey()}`, [
      ['Mã', 'Dịch vụ', 'Khách hàng', 'Điện thoại', 'Thời gian', 'Kỹ thuật viên', 'Trạng thái', 'Giá trị'],
      ...rows.map((item) => [item.id, item.service, item.customer, item.phone, item.scheduledAt ? formatDateTime(item.scheduledAt) : item.time, item.technician ?? '', adminLabel(item.status), item.amount]),
    ])

  return (
    <Card>
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <ChoiceGroup legend="Hiển thị" className="flex flex-wrap gap-2">
          {views.map((item) => (
            <Choice key={item.id} name="view" checked={view.id === item.id} onChange={() => { update('view', item.id); setShown(PAGE) }} className="items-center !px-4 !py-2 font-semibold">{item.label}</Choice>
          ))}
        </ChoiceGroup>
        <label className="lg:w-72">
          <span className="mb-1.5 block text-sm font-semibold">Tìm</span>
          <input type="search" className="control" placeholder="Mã, khách, điện thoại, kỹ thuật viên" value={keyword} onChange={(event) => { setKeyword(event.target.value); update('q', event.target.value) }} />
        </label>
      </div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">{rows.length} lịch hẹn</p>
        <Button variant="ghost" onClick={save} disabled={rows.length === 0}><Download size={18} aria-hidden />Tải CSV</Button>
      </div>
      {rows.length === 0 ? <EmptyState icon={SearchX} title="Không có lịch hẹn nào" /> : (
        <Table
          label="Danh sách lịch hẹn"
          rows={rows.slice(0, shown)}
          rowKey={(item) => item.id}
          columns={[
            { key: 'service', title: 'Dịch vụ', cell: (item) => <Link to={`/admin/bookings/${encodeURIComponent(item.id)}`} state={{ list: `?${params}` }} className="font-semibold text-primary hover:underline">{item.service}<span className="block font-normal text-muted">{item.id}</span></Link> },
            { key: 'customer', title: 'Khách hàng', cell: (item) => <>{item.customer}<span className="block text-muted">{item.phone}</span></> },
            { key: 'time', title: 'Thời gian', cell: (item) => formatAppointment(item) },
            { key: 'technician', title: 'Kỹ thuật viên', cell: (item) => item.technician },
            { key: 'status', title: 'Trạng thái', cell: (item) => <><AdminStatus status={item.status} />{item.status === 'Đã thanh toán' && <span className="mt-1 block text-xs text-muted">Đã thanh toán</span>}{attention(item) && item.status !== 'Từ chối' && <span className="mt-1 block max-w-44 text-xs font-medium text-danger">{attention(item)}</span>}</> },
            { key: 'amount', title: 'Giá trị', right: true, cell: (item) => formatCurrency(item.amount) },
          ]}
        />
      )}
      {rows.length > shown && <Button variant="secondary" className="mt-4 w-full" onClick={() => setShown(shown + PAGE)}>Xem thêm</Button>}
    </Card>
  )
}
