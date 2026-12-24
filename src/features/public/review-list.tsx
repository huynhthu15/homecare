import { Stars } from '@/components/ui/rating'
import { formatDay } from '@/lib/format'
import type { Review } from '@/lib/visit-types'

/** Family names are shortened, since these pages are open to everyone. */
export const shortName = (name: string) => {
  const words = name.trim().split(/\s+/)
  return words.length < 2 ? name : `${words[0]} ${words.slice(1, -1).map((word) => `${word[0]}.`).join(' ')} ${words.at(-1)}`.replace(/\s+/g, ' ')
}

export function ReviewList({ reviews, show }: { reviews: Review[]; show: 'service' | 'technician' }) {
  if (reviews.length === 0) return <p className="text-sm text-muted">Chưa có đánh giá nào.</p>
  return (
    <ul className="divide-y divide-line">
      {reviews.map((item) => (
        <li key={item.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold">{shortName(item.customerName)}</span>
            <Stars value={item.rating} />
            <span className="text-sm text-muted">{formatDay(item.createdAt)}</span>
          </div>
          {item.comment && <p className="mt-1 [overflow-wrap:anywhere]">{item.comment}</p>}
          <p className="mt-1 text-sm text-muted">{[show === 'service' ? item.service : `Kỹ thuật viên ${item.technicianName}`, ...item.tags].join(', ')}</p>
        </li>
      ))}
    </ul>
  )
}
