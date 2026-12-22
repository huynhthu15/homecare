import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { progressSteps } from '@/lib/booking-status'
import { buttonClass } from './button'

interface Props {
  title: string
  detail: string
  cta: string
  to: string
  /** Progress of a visit under way, as an index in `progressSteps`. */
  step?: number
}

/** The one dark surface in the app: what is happening, or needs doing, right now. */
export function NowPanel({ title, detail, cta, to, step }: Props) {
  return (
    <section aria-labelledby="now-title" className="rounded-card bg-sky-950 p-5 text-white sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id="now-title" className="text-2xl font-bold leading-snug sm:text-3xl">{title}</h2>
          <p className="mt-1.5 text-sky-100">{detail}</p>
        </div>
        <Link to={to} className={buttonClass('cta', 'shrink-0 focus-visible:outline-white')}>{cta}</Link>
      </div>
      {step !== undefined && (
        <div className="mt-6">
          <div aria-hidden className="flex gap-1.5">
            {progressSteps.map((item, index) => (
              <span key={item.label} className={clsx('h-1.5 flex-1 rounded-full', index <= step ? 'bg-orange-400' : 'bg-white/20')} />
            ))}
          </div>
          <p className="mt-2 text-sm text-sky-100">Bước {step + 1} trên {progressSteps.length}: {progressSteps[step]?.label.toLowerCase()}</p>
        </div>
      )}
    </section>
  )
}
