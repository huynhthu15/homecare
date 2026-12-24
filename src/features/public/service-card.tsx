import { Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cardClass } from '@/components/ui/card'
import { RatingValue } from '@/components/ui/rating'
import { formatCurrency } from '@/lib/format'
import type { Service } from '@/lib/types'

export const ServiceCard = ({ service, price }: { service: Service; price?: number }) => (
  <Link to={`/services/${encodeURIComponent(service.id)}`} className={`${cardClass} flex h-full flex-col p-4 transition-colors hover:border-primary`}>
    <span className="flex items-start justify-between gap-3">
      <span className="font-semibold">{service.title}</span>
      <RatingValue value={service.rating} count={service.ratingCount} className="mt-0.5 shrink-0 text-sm" />
    </span>
    <span className="mt-1 text-sm text-muted">{service.description}</span>
    <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-sm">
      <span className="text-base font-bold tabular-nums">{price ? `Từ ${formatCurrency(price)}` : 'Xem giá'}</span>
      <span className="flex items-center gap-1 text-muted"><Clock3 size={14} aria-hidden />{service.duration}</span>
    </span>
  </Link>
)
