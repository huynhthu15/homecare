import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cardClass } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'
import { useServices } from '@/lib/queries'
import { useStartingPrice } from '@/lib/use-starting-price'

const shortcuts = [
  { id: 'cleaning-aircon', title: 'Đặt vệ sinh máy lạnh' },
  { id: 'repair-electric', title: 'Đặt sửa chữa điện' },
  { id: 'appliance-maintenance', title: 'Đặt bảo trì thiết bị' },
]

export function QuickBooking() {
  const services = useServices().data ?? []
  const priceOf = useStartingPrice()
  return (
    <section aria-label="Đặt nhanh" className={`${cardClass} grid divide-y divide-line overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
      {shortcuts.map(({ id, title }) => {
        const service = services.find((item) => item.id === id)
        const price = service && priceOf(service)
        return (
          <Link key={id} to={`/book?service=${id}`} className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
            <span className="min-w-0"><span className="block font-semibold">{title}</span>
            <span className="text-sm text-muted">{price ? `Từ ${formatCurrency(price)}, ${service.duration}` : 'Xem giá'}</span></span>
            <ChevronRight size={20} className="shrink-0 text-muted sm:hidden" aria-hidden />
          </Link>
        )
      })}
    </section>
  )
}
