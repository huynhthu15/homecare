import { BadgePercent, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { Table } from '@/components/ui/table'
import { errorMessage } from '@/lib/api'
import { domainLabel, formatCurrency } from '@/lib/format'
import { dateKey, formatDateKey } from '@/lib/schedule'
import type { Voucher } from '@/lib/types'
import { useAdminVouchers, useSaveVoucher, type AdminVoucher } from './admin-queries'
import { VoucherForm } from './voucher-form'

function StateBadge({ voucher }: { voucher: Voucher }) {
  if (voucher.expiresAt < dateKey()) return <Badge>Hết hạn</Badge>
  return voucher.active === false ? <Badge>Đang tắt</Badge> : <Badge tone="success">Đang dùng</Badge>
}

export default function AdminVouchersPage() {
  const [editing, setEditing] = useState<Partial<Voucher> | null>(null)
  const close = () => setEditing(null)
  return (
    <>
      <PageHeader title="Ưu đãi" action={<Button onClick={() => setEditing({})}><Plus size={18} aria-hidden />Tạo mã</Button>} />
      <Card>
        <Loaded queries={[useAdminVouchers()]}>
          {(vouchers) => vouchers.length === 0 ? <EmptyState icon={BadgePercent} title="Chưa có mã nào" /> : <Vouchers vouchers={vouchers} onEdit={setEditing} />}
        </Loaded>
      </Card>
      <Dialog open={Boolean(editing)} onOpenChange={close} keepOpen title={editing?.code ? `Sửa mã ${editing.code}` : 'Tạo mã ưu đãi'}>
        {editing && <VoucherForm voucher={editing} onDone={close} />}
      </Dialog>
    </>
  )
}

function Vouchers({ vouchers, onEdit }: { vouchers: AdminVoucher[]; onEdit: (voucher: Voucher) => void }) {
  const save = useSaveVoucher()
  const toggle = (item: AdminVoucher) =>
    save.mutate({ code: item.code, active: item.active === false }, {
      onSuccess: () => toast.success(item.active === false ? `Đã bật mã ${item.code}` : `Đã tắt mã ${item.code}`),
      onError: (error) => toast.error(errorMessage(error)),
    })

  return (
    <Table
      label="Danh sách mã ưu đãi"
      rows={vouchers}
      rowKey={(item) => item.code}
      columns={[
        { key: 'code', title: 'Mã', cell: (item) => <><span className="font-semibold">{item.code}</span><span className="block text-muted">{item.title}</span></> },
        { key: 'discount', title: 'Giảm', right: true, cell: (item) => formatCurrency(item.discount) },
        { key: 'terms', title: 'Áp dụng', cell: (item) => <>{item.domain ? domainLabel(item.domain) : 'Mọi dịch vụ'}<span className="block text-muted">{item.minAmount > 0 ? `Từ ${formatCurrency(item.minAmount)}` : 'Không cần tối thiểu'}</span></> },
        { key: 'expires', title: 'Hết hạn', cell: (item) => formatDateKey(item.expiresAt) },
        { key: 'used', title: 'Đã dùng', right: true, cell: (item) => item.used },
        { key: 'state', title: 'Trạng thái', cell: (item) => <StateBadge voucher={item} /> },
        {
          key: 'actions', title: 'Thao tác', right: true, cell: (item) => (
            <span className="inline-flex">
              <Button variant="ghost" onClick={() => onEdit(item)} aria-label={`Sửa ${item.code}`}>Sửa</Button>
              <Button variant="ghost" disabled={save.isPending} onClick={() => toggle(item)} aria-label={`${item.active === false ? 'Bật' : 'Tắt'} ${item.code}`}>{item.active === false ? 'Bật' : 'Tắt'}</Button>
            </span>
          ),
        },
      ]}
    />
  )
}
