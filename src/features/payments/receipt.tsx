import { Printer } from 'lucide-react'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatDateTime } from '@/lib/format'
import type { Payment } from '@/lib/types'

export function Receipt({ payment }: { payment: Payment }) {
  const rows = [
    ['Mã giao dịch', payment.id],
    ['Mã lịch hẹn', payment.bookingId],
    ['Dịch vụ', payment.service],
    ['Thời gian', formatDateTime(payment.createdAt)],
    ['Phương thức', payment.gateway || payment.method],
    ['Mã tham chiếu', payment.gatewayRef],
    ['Trạng thái', payment.status],
    ['Hoàn tiền lúc', payment.refundedAt && formatDateTime(payment.refundedAt)],
  ].filter(([, value]) => value)

  return (
    <div className="print-area p-4">
      <Logo />
      <p className="mt-4 text-sm text-muted">Biên nhận thanh toán</p>
      <p className="text-3xl font-bold tabular-nums">{formatCurrency(payment.amount)}</p>
      <dl className="mt-4 divide-y divide-line text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">{label}</dt>
            <dd className="break-all text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Button variant="secondary" className="no-print mt-4 w-full" onClick={() => window.print()}>
        <Printer size={18} aria-hidden />In hoặc lưu PDF
      </Button>
    </div>
  )
}
