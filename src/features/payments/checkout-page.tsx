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
import { needsPayment } from '@/lib/booking-status'
import { formatCurrency } from '@/lib/format'
import { quotePayment } from '@/lib/pricing'
import { useBookingOptions, useBookings, useCreatePayment, useGateways } from '@/lib/queries'
import { formatAppointment } from '@/lib/schedule'
import type { Booking, Gateway } from '@/lib/types'

export default function CheckoutPage() {
  const { bookingId } = useParams()
  return (
    <>
      <Link to="/payments" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Thanh toán</Link>
      <PageHeader title="Hoàn tất thanh toán" />
      <Loaded queries={[useBookings(), useGateways(), useBookingOptions()]}>
        {(bookings, gateways, options) => {
          const booking = bookings.find((item) => item.id === bookingId)
          if (!booking || !needsPayment(booking)) {
            return (
              <EmptyState
                icon={FlaskConical}
                title={booking ? 'Lịch hẹn này không cần thanh toán' : 'Không tìm thấy lịch hẹn'}
                action={<Link to={booking ? `/bookings/${encodeURIComponent(booking.id)}` : '/bookings'} className={buttonClass('primary')}>Xem lịch hẹn</Link>}
              />
            )
          }
          return <Checkout booking={booking} gateways={gateways} protectionRate={options.paymentProtectionRate} />
        }}
      </Loaded>
    </>
  )
}

function Checkout({ booking, gateways, protectionRate }: { booking: Booking; gateways: Gateway[]; protectionRate: number }) {
  const navigate = useNavigate()
  const pay = useCreatePayment()
  const [gatewayId, setGatewayId] = useState(gateways[0]?.id)
  const gateway = gateways.find((item) => item.id === gatewayId)
  const quote = quotePayment(booking.amount, gateway?.fee ?? 0, protectionRate)

  const submit = () => {
    if (!gateway) return
    pay.mutate(
      {
        bookingId: booking.id,
        service: booking.service,
        method: gateway.name,
        methodDetail: gateway.detail,
        gateway: gateway.name,
        gatewayRef: `${gateway.referencePrefix}-${Date.now().toString().slice(-8)}`,
        amount: quote.total,
      },
      {
        onSuccess: () => {
          toast.success(gateway.cash ? 'Bạn sẽ trả tiền mặt khi kỹ thuật viên làm xong' : 'Đã ghi nhận thanh toán')
          navigate(`/bookings/${encodeURIComponent(booking.id)}`, { replace: true })
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card>
        <ChoiceGroup legend="Phương thức" className="grid gap-3">
          {gateways.map((item) => (
            <Choice key={item.id} name="gateway" checked={gatewayId === item.id} onChange={() => setGatewayId(item.id)} className="justify-between gap-4 !p-4">
              <span>
                <span className="block text-base font-semibold">{item.name}</span>
                <span className="text-muted">{item.detail}</span>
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
        <Button variant="cta" className="mt-4 h-12 w-full text-base" loading={pay.isPending} disabled={!gateway} onClick={submit}>
          {gateway?.cash ? 'Xác nhận trả tiền mặt' : `Thanh toán ${formatCurrency(quote.total)}`}
        </Button>
      </Card>
    </div>
  )
}
