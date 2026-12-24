import clsx from 'clsx'
import { Star } from 'lucide-react'
import { formatRating } from '@/lib/format'

/** An average with one star, as in lists: 4,9 (812). */
export function RatingValue({ value, count, className }: { value: number; count?: number; className?: string }) {
  if (count === 0) return <span className={clsx('text-muted', className)}>Chưa có đánh giá</span>
  return (
    <span className={clsx('inline-flex items-center gap-1', className)}>
      <Star size={14} className="fill-cta text-cta" aria-hidden />
      <span className="font-semibold">{formatRating(value)}</span>
      <span className="sr-only"> trên 5 sao</span>
      {count !== undefined && <span className="text-muted">({count.toLocaleString('vi-VN')}<span className="sr-only"> đánh giá</span>)</span>}
    </span>
  )
}

export const Stars = ({ value }: { value: number }) => (
  <span role="img" aria-label={`${value} trên 5 sao`} className="inline-flex gap-0.5">
    {[1, 2, 3, 4, 5].map((item) => (
      <Star key={item} size={16} className={item <= value ? 'fill-cta text-cta' : 'text-control'} aria-hidden />
    ))}
  </span>
)

const words = ['', 'Rất tệ', 'Chưa tốt', 'Tạm được', 'Tốt', 'Rất tốt']

/** Five real radio buttons drawn as stars. */
export function RatingInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">Bạn chấm mấy sao?</legend>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((item) => (
          <label key={item} className="relative flex size-11 items-center justify-center rounded-control has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
            <input type="radio" name="rating" checked={value === item} onChange={() => onChange(item)} className="absolute inset-0 size-full cursor-[inherit] opacity-0" aria-label={`${item} sao, ${words[item]}`} />
            <Star size={30} className={clsx('transition-colors', item <= value ? 'fill-cta text-cta' : 'text-control')} aria-hidden />
          </label>
        ))}
        <span aria-hidden className="ml-2 text-sm text-muted">{words[value]}</span>
      </div>
    </fieldset>
  )
}
