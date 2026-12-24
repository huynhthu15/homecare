import { Link } from 'react-router-dom'
import { cardClass } from '@/components/ui/card'
import { domainLabel, formatCurrency } from '@/lib/format'
import type { Service } from '@/lib/types'
import { useStartingPrice } from '@/lib/use-starting-price'

const groups = ['Cleaning', 'Repair', 'Appliance'] as const
const SHOWN = 5

/** The most reviewed services of each group with the price a customer can really pay. */
export function PriceBoard({ services }: { services: Service[] }) {
  const priceOf = useStartingPrice()
  return (
    <div className={`${cardClass} grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0`}>
      {groups.map((group) => (
        <div key={group} className="p-4 sm:p-5">
          <h3 className="font-semibold">{domainLabel(group)}</h3>
          <ul className="mt-2 divide-y divide-line">
            {services.filter((item) => item.domain === group).sort((a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0)).slice(0, SHOWN).map((item) => (
              <li key={item.id}>
                <Link to={`/services/${encodeURIComponent(item.id)}`} className="flex min-h-12 items-center justify-between gap-3 rounded-control py-2 text-sm transition-colors hover:text-primary">
                  <span>{item.title}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatCurrency(priceOf(item) ?? item.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
