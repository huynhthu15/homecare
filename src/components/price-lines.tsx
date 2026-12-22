import { formatCurrency } from '@/lib/format'
import type { Quote } from '@/lib/pricing'

export function PriceLines({ quote }: { quote: Quote }) {
  return (
    <dl className="space-y-2 text-sm">
      {quote.lines.map((line) => (
        <div key={line.label} className="flex justify-between gap-4">
          <dt className="text-muted">{line.label}</dt>
          <dd className="shrink-0 font-medium tabular-nums">{formatCurrency(line.amount)}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
        <dt className="font-semibold">Tổng cộng</dt>
        <dd className="shrink-0 text-xl font-bold tabular-nums">{formatCurrency(quote.total)}</dd>
      </div>
    </dl>
  )
}
