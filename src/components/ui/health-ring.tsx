import clsx from 'clsx'

const RADIUS = 20
const LENGTH = 2 * Math.PI * RADIUS

export const healthTone = (health: number) => (health >= 80 ? 'success' : health >= 60 ? 'warning' : 'danger')
export const healthLabel = (health: number) =>
  ({ success: 'Tốt', warning: 'Cần chú ý', danger: 'Cần kiểm tra' })[healthTone(health)]

const strokes = { success: 'stroke-success', warning: 'stroke-warning', danger: 'stroke-danger' }

export function HealthRing({ health, className }: { health: number; className?: string }) {
  const value = Math.round(Math.min(Math.max(health, 0), 100))
  return (
    <svg viewBox="0 0 48 48" role="img" aria-label={`Tình trạng ${value}%`} className={clsx('shrink-0', className ?? 'size-14')}>
      <circle cx="24" cy="24" r={RADIUS} fill="none" strokeWidth="4" className="stroke-line" />
      <circle
        cx="24"
        cy="24"
        r={RADIUS}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * LENGTH} ${LENGTH}`}
        transform="rotate(-90 24 24)"
        className={strokes[healthTone(value)]}
      />
      <text x="24" y="24" dy="0.36em" textAnchor="middle" className="fill-ink text-[12px] font-bold">
        {value}%
      </text>
    </svg>
  )
}
