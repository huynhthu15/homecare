import { BadgePercent, Copy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { domainLabel, formatCurrency } from '@/lib/format'
import { useBookingOptions } from '@/lib/queries'
import { formatDateKey } from '@/lib/schedule'
import type { Voucher } from '@/lib/types'

async function copy(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    toast.success(`Đã chép mã ${code}`)
  } catch {
    // Browsers refuse on insecure addresses; the code is on screen to type.
    toast.info(`Mã của bạn là ${code}`)
  }
}

export default function OffersPage() {
  return (
    <>
      <PageHeader title="Ưu đãi" description="Mỗi lịch hẹn dùng được một mã. Nhập mã ở bước xác nhận." />
      <Loaded queries={[useBookingOptions()]}>
        {({ vouchers }) => vouchers.length === 0
          ? <Card><EmptyState icon={BadgePercent} title="Hiện chưa có ưu đãi" /></Card>
          : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{vouchers.map((item) => <li key={item.code}><Offer voucher={item} /></li>)}</ul>}
      </Loaded>
    </>
  )
}

function Offer({ voucher }: { voucher: Voucher }) {
  const terms = [
    voucher.domain ? `Nhóm ${domainLabel(voucher.domain).toLowerCase()}` : 'Mọi dịch vụ',
    voucher.minAmount > 0 ? `Lịch hẹn từ ${formatCurrency(voucher.minAmount)}` : 'Không cần giá trị tối thiểu',
    `Dùng đến hết ngày ${formatDateKey(voucher.expiresAt)}`,
  ]
  return (
    <Card className="flex h-full flex-col">
      <p className="text-2xl font-bold tabular-nums text-primary">{formatCurrency(voucher.discount)}</p>
      <h2 className="mt-1 font-semibold">{voucher.title}</h2>
      {voucher.description && <p className="mt-1 text-sm text-muted">{voucher.description}</p>}
      <ul className="mt-3 list-inside list-disc space-y-1 text-sm">{terms.map((item) => <li key={item}>{item}</li>)}</ul>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <Link to={`/book?voucher=${encodeURIComponent(voucher.code)}`} aria-label={`Đặt lịch với mã ${voucher.code}`} className={buttonClass('primary')}>Đặt lịch với mã này</Link>
        <Button variant="secondary" className="border-dashed font-mono tracking-wide" onClick={() => void copy(voucher.code)} aria-label={`Chép mã ${voucher.code}`}><Copy size={16} aria-hidden />{voucher.code}</Button>
      </div>
    </Card>
  )
}
