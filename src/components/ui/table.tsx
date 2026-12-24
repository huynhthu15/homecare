import type { ReactNode } from 'react'

export interface TableColumn<T> {
  key: string
  title: string
  cell: (row: T) => ReactNode
  right?: boolean
  /** Width class, to line up several tables on one page. */
  width?: string
}

interface Props<T> {
  label: string
  columns: TableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
}

/** Scrolls sideways inside its own box on narrow screens; the box takes focus so the keyboard can scroll it. */
export function Table<T>({ label, columns, rows, rowKey }: Props<T>) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative -mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
      <table className="w-full min-w-max text-left text-sm">
        <thead>
          <tr className="border-b border-line text-muted">
            {columns.map((item) => (
              <th key={item.key} scope="col" className={`whitespace-nowrap px-3 py-2 font-semibold first:pl-0 last:pr-0 ${item.right ? 'text-right' : ''} ${item.width ?? ''}`}>{item.title}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((item) => (
                <td key={item.key} className={`px-3 py-3 first:pl-0 last:pr-0 ${item.right ? 'text-right tabular-nums' : ''}`}>{item.cell(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
