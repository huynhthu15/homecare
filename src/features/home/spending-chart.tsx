import { useState } from 'react'
import { formatCurrency } from '@/lib/format'
import type { MonthTotal } from './spending'

/** One series, so the card title names it. The headline follows the bar being pointed at or focused. */
export function SpendingChart({ months }: { months: MonthTotal[] }) {
  const [selected, setSelected] = useState(months.length - 1)
  const highest = Math.max(...months.map((item) => item.total), 1)
  const current = months[selected]
  const reset = () => setSelected(months.length - 1)

  return (
    <div>
      <p className="text-2xl font-bold tabular-nums">{formatCurrency(current?.total ?? 0)}</p>
      <p className="text-sm text-muted">Tháng {Number(current?.key.slice(5))}/{current?.key.slice(0, 4)}</p>
      <ul className="mt-4 flex h-36 border-b border-line" onMouseLeave={reset}>
        {months.map((item, index) => (
          <li key={item.key} className="flex-1">
            <button
              type="button"
              onMouseEnter={() => setSelected(index)}
              onFocus={() => setSelected(index)}
              onClick={() => setSelected(index)}
              aria-label={`Tháng ${Number(item.key.slice(5))}: ${formatCurrency(item.total)}`}
              className="flex h-full w-full items-end justify-center"
            >
              {item.total > 0 && (
                <span
                  className={`w-6 rounded-t bg-primary transition-opacity ${index === selected ? '' : 'opacity-50'}`}
                  style={{ height: `${Math.max((item.total / highest) * 100, 3)}%` }}
                />
              )}
            </button>
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-2 flex text-center text-xs text-muted">
        {months.map((item) => <span key={item.key} className="flex-1">{item.label}</span>)}
      </div>
    </div>
  )
}
