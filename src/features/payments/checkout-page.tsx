import { ArrowLeft, FlaskConical } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PriceLines } from '@/components/price-lines'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { isFinished, isMissed, needsPayment } from '@/lib/booking-status'
import { formatCurrency } from '@/lib/format'
import { quotePayment } from '@/lib/pricing'
import { useBookingOptions, useBookings, useCreatePayment, useGateways, usePaymentMethods } from '@/lib/queries'
import { formatAppointment } from '@/lib/schedule'
import type { Booking, Gateway, PaymentMethod } from '@/lib/types'

export default function CheckoutPage() {
  const { bookingId } = useParams()
  return (
    <>
      <Link to="/payments" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Thanh toán</Link>
      <PageHeader title="Hoàn tất thanh toán" />
      <Loaded queries={[useBookings(), useGateways(), useBookingOptions(), usePaymentMethods()]}>
        {(bookings, gateways, options, saved) => {
          const booking = bookings.find((item) => item.id === bookingId)
          if (!booking || !needsPayment(booking)) {
            return (
              <EmptyState
                icon={FlaskConical}
                title={!booking ? 'Không tìm thấy lịch hẹn' : missed(booking) ? 'Lịch hẹn này đã qua giờ hẹn' : 'Lịch hẹn này không cần thanh toán'}
                description={booking && missed(booking) ? 'Hãy đổi sang ngày khác rồi thanh toán.' : undefined}
                action={<Link to={booking ? `/bookings/${encodeURIComponent(booking.id)}` : '/bookings'} className={buttonClass('primary')}>Xem lịch hẹn</Link>}
              />
            )
          }
          return <Checkout booking={booking} gateways={gateways} saved={saved} protectionRate={options.paymentProtectionRate} />
        }}
      </Loaded>
    </>
  )
}

const missed = (booking: Booking) => !isFinished(booking.status) && isMissed(booking)

function Checkout({ booking, gateways, saved, protectionRate }: { booking: Booking; gateways: Gateway[]; saved: PaymentMethod[]; protectionRate: number }) {
  const navigate = useNavigate()
  const pay = useCreatePayment()
  // The account used or changed last is the likely choice.
  const recent = [...saved].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const [gatewayId, setGatewayId] = useState(recent?.id ?? gateways[0]?.id)
  const gateway = gateways.find((item) => item.id === gatewayId)
  const quote = quotePayment(booking.amount, gateway?.fee ?? 0, protectionRate)

  const submit = () => {
    if (!gateway) return
    pay.mutate(
      {
        bookingId: booking.id,
        gateway: gateway.name,
        gatewayRef: `${gateway.referencePrefix}-${Date.now().toString().slice(-8)}`,
        amount: quote.total,
      },
      {
        onSuccess: () => {
          toast.success(gateway.cash && !isFinished(booking.status) ? 'Bạn sẽ trả tiền mặt khi kỹ thuật viên làm xong' : 'Đã ghi nhận thanh toán')
          navigate(`/bookings/${encodeURIComponent(booking.id)}`, { replace: true })
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  return (
    <div className="grid items-start gap-4 pb-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pb-0">
      <Card>
        <ChoiceGroup legend="Phương thức" className="grid gap-3">
          {gateways.map((item) => (
            <Choice key={item.id} name="gateway" checked={gatewayId === item.id} onChange={() => setGatewayId(item.id)} className="justify-between gap-4 !p-4">
              <span>
                <span className="block text-base font-semibold">{item.name}</span>
                <span className="text-muted">{item.cash && isFinished(booking.status) ? 'Bạn đã đưa tiền mặt cho kỹ thuật viên' : item.detail}</span>
                <SavedAccount account={saved.find((other) => other.id === item.id)?.accountValue} />
              </span>
              <span className="shrink-0 font-medium">{item.fee ? `+${formatCurrency(item.fee)}` : 'Miễn phí'}</span>
            </Choice>
          ))}
        </ChoiceGroup>
      </Card>
      <Card title={booking.service} description={formatAppointment(booking)}>
        <PriceLines quote={quote} />
        <p className="mt-4 flex gap-2 rounded-control bg-warning-soft p-3 text-sm text-warning">
          <FlaskConical size={18} className="mt-0.5 shrink-0" aria-hidden />
          Đây là thanh toán mô phỏng. Không có khoản tiền thật nào bị trừ.
        </p>
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 border-t border-line bg-surface p-3 lg:static lg:mt-4 lg:border-0 lg:p-0">
          <p className="mr-auto text-sm lg:hidden">
            <span className="block text-muted">Tổng cộng</span>
            <span className="text-base font-bold tabular-nums">{formatCurrency(quote.total)}</span>
          </p>
          <Button variant="cta" className="h-12 !text-base lg:w-full" loading={pay.isPending} disabled={!gateway} onClick={submit}>
            {gateway?.cash ? (isFinished(booking.status) ? 'Xác nhận đã trả tiền mặt' : 'Xác nhận trả tiền mặt') : <>Thanh toán<span className="hidden lg:inline"> {formatCurrency(quote.total)}</span></>}
          </Button>
        </div>
      </Card>
    </div>
  )
}

const SavedAccount = ({ account }: { account?: string }) =>
  account ? <span className="mt-1 block font-medium">Dùng tài khoản đã lưu: {account}</span> : null
