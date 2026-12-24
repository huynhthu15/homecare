export interface Bar {
  key: string
  label: string
  value: number
}

/** Horizontal bars with their values written out, for comparing a few groups. */
export function BarList({ bars, format }: { bars: Bar[]; format: (value: number) => string }) {
  const highest = Math.max(...bars.map((item) => item.value), 1)
  return (
    <ul className="space-y-3">
      {bars.map((item) => (
        <li key={item.key}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">{item.label}</span>
            <span className="shrink-0 tabular-nums text-muted">{format(item.value)}</span>
          </div>
          <div aria-hidden className="mt-1.5 h-2 rounded-full bg-subtle">
            {item.value > 0 && <div className="h-full min-w-2 rounded-full bg-primary" style={{ width: `${(item.value / highest) * 100}%` }} />}
          </div>
        </li>
      ))}
    </ul>
  )
}
