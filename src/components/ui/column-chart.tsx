import { useState } from 'react'

export interface Column {
  key: string
  /** Under the column. */
  label: string
  /** In the headline while the column is selected. */
  name: string
  value: number
}

/** One series, so the card title names it. The headline follows the column being pointed at or focused. */
export function ColumnChart({ columns, format }: { columns: Column[]; format: (value: number) => string }) {
  const last = columns.length - 1
  const [selected, setSelected] = useState(last)
  const highest = Math.max(...columns.map((item) => item.value), 1)
  const current = columns[Math.min(selected, last)]
  const reset = () => setSelected(last)

  return (
    <div>
      <p className="text-2xl font-bold tabular-nums">{format(current?.value ?? 0)}</p>
      <p className="text-sm text-muted">{current?.name}</p>
      <ul className="mt-4 flex h-36 border-b border-line" onMouseLeave={reset}>
        {columns.map((item, index) => (
          <li key={item.key} className="min-w-0 flex-1">
            <button
              type="button"
              onMouseEnter={() => setSelected(index)}
              onFocus={() => setSelected(index)}
              onClick={() => setSelected(index)}
              aria-label={`${item.name}: ${format(item.value)}`}
              className="flex h-full w-full items-end justify-center"
            >
              {item.value > 0 && (
                <span
                  className={`w-3/5 max-w-6 rounded-t bg-primary transition-opacity ${index === selected ? '' : 'opacity-50'}`}
                  style={{ height: `${Math.max((item.value / highest) * 100, 3)}%` }}
                />
              )}
            </button>
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-2 flex text-center text-xs text-muted">
        {columns.map((item) => <span key={item.key} className="min-w-0 flex-1">{item.label}</span>)}
      </div>
    </div>
  )
}
