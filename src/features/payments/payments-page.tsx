import { ChartColumn, CircleCheck, ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { needsPayment } from '@/lib/booking-status'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { useBookingOptions, useBookings, usePayments } from '@/lib/queries'
import { paymentFeeNote } from '@/lib/pricing'
import { formatAppointment } from '@/lib/schedule'
import type { Booking, Payment } from '@/lib/types'
import { Receipt } from './receipt'

export default function PaymentsPage() {
  return (
    <>
      <PageHeader title="Thanh toán" action={<Link to="/spending" className={buttonClass('secondary')}><ChartColumn size={18} aria-hidden />Xem chi tiêu</Link>} />
      <Loaded queries={[useBookings(), usePayments(), useBookingOptions()]}>
        {(bookings, payments, options) => (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Pending bookings={bookings.filter((item) => needsPayment(item))} protectionRate={options.paymentProtectionRate} />
            <History payments={[...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))} />
          </div>
        )}
      </Loaded>
    </>
  )
}

function Pending({ bookings, protectionRate }: { bookings: Booking[]; protectionRate: number }) {
  return (
    <Card title="Cần thanh toán" description={bookings.length > 0 ? paymentFeeNote(protectionRate) : undefined}>
      {bookings.length === 0 && <EmptyState icon={CircleCheck} title="Bạn đã thanh toán hết" />}
      <ul className="divide-y divide-line">
        {bookings.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{item.service}</p>
              <p className="text-sm text-muted">{formatAppointment(item)}</p>
              <p className="mt-1 font-bold tabular-nums">{formatCurrency(item.amount)}</p>
            </div>
            <Link to={`/payments/${encodeURIComponent(item.id)}`} aria-label={`Thanh toán ${item.service} ${item.id}`} className={buttonClass('cta')}>Thanh toán</Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function History({ payments }: { payments: Payment[] }) {
  const [selected, setSelected] = useState<Payment | null>(null)
  return (
    <Card title="Lịch sử">
      {payments.length === 0 && <EmptyState icon={ReceiptText} title="Chưa có giao dịch" />}
      <ul className="divide-y divide-line">
        {payments.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{item.service}</p>
              <p className="text-sm text-muted">{formatDateTime(item.createdAt)}, {item.gateway || item.method}</p>
              {item.status !== 'Thành công' && <p className="text-sm font-medium">{item.status}</p>}
            </div>
            <div className="flex shrink-0 flex-col items-end sm:flex-row sm:items-center sm:gap-2">
            <span className="font-semibold tabular-nums">{formatCurrency(item.amount)}</span>
            <Button variant="ghost" className="-mr-4 sm:mr-0" onClick={() => setSelected(item)} aria-label={`Biên nhận ${item.service} ${item.id}`}>Biên nhận</Button>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={Boolean(selected)} onOpenChange={() => setSelected(null)} title="Biên nhận">
        {selected && <Receipt payment={selected} />}
      </Dialog>
    </Card>
  )
}
