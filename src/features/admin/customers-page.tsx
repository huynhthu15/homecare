import { Download, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { Table } from '@/components/ui/table'
import { downloadCsv } from '@/lib/csv'
import { formatCurrency, formatDay, matchesText } from '@/lib/format'
import { dateKey } from '@/lib/schedule'
import { useAdminCustomers, type AdminCustomer } from './admin-queries'

export default function AdminCustomersPage() {
  return (
    <>
      <PageHeader title="Khách hàng" />
      <Loaded queries={[useAdminCustomers()]}>{(customers) => <Customers customers={customers} />}</Loaded>
    </>
  )
}

function Customers({ customers }: { customers: AdminCustomer[] }) {
  const [keyword, setKeyword] = useState('')
  const rows = customers.filter((item) => matchesText(`${item.name} ${item.email} ${item.phone} ${item.address}`, keyword)).sort((a, b) => b.spent - a.spent)
  const save = () =>
    downloadCsv(`homecare-khach-hang-${dateKey()}`, [
      ['Tên', 'Email', 'Điện thoại', 'Địa chỉ', 'Số lịch hẹn', 'Đã chi'],
      ...rows.map((item) => [item.name, item.email, item.phone, item.address, item.bookings, item.spent]),
    ])

  return (
    <Card>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="sm:w-80">
          <span className="mb-1.5 block text-sm font-semibold">Tìm khách hàng</span>
          <input type="search" className="control" placeholder="Tên, email, điện thoại, địa chỉ" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        </label>
        <Button variant="ghost" onClick={save} disabled={rows.length === 0}><Download size={18} aria-hidden />Tải CSV</Button>
      </div>
      {rows.length === 0 ? <EmptyState icon={SearchX} title="Không tìm thấy khách hàng" /> : (
        <Table
          label="Danh sách khách hàng"
          rows={rows}
          rowKey={(item) => item.id}
          columns={[
            { key: 'name', title: 'Khách hàng', cell: (item) => <><span className="font-semibold">{item.name}</span><span className="block text-muted">{item.email}</span></> },
            { key: 'phone', title: 'Điện thoại', cell: (item) => item.phone || 'Chưa có' },
            { key: 'bookings', title: 'Lịch hẹn', cell: (item) => `${item.bookings}, đã xong ${item.finished}` },
            { key: 'last', title: 'Đặt gần nhất', cell: (item) => (item.lastBookingAt ? formatDay(item.lastBookingAt) : 'Chưa đặt') },
            { key: 'spent', title: 'Đã chi', right: true, cell: (item) => formatCurrency(item.spent) },
          ]}
        />
      )}
    </Card>
  )
}
