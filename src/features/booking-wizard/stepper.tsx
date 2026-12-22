import clsx from 'clsx'
import { Check } from 'lucide-react'
import { stepLabels } from './draft'

export function Stepper({ step, onSelect }: { step: number; onSelect: (step: number) => void }) {
  return (
    <nav aria-label="Các bước đặt lịch">
      <p className="mb-2 text-sm font-medium text-muted">Bước {step + 1} trên {stepLabels.length}</p>
      <ol className="grid grid-cols-4 gap-2">
        {stepLabels.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              disabled={index >= step}
              onClick={() => onSelect(index)}
              aria-current={index === step ? 'step' : undefined}
              className={clsx(
                'flex min-h-11 w-full items-center gap-1 border-t-4 pt-2 text-left text-xs font-semibold transition-colors sm:text-sm',
                index <= step ? 'border-primary' : 'border-line text-muted',
                index < step && 'text-primary hover:underline',
              )}
            >
              {index < step && <Check size={14} aria-hidden />}
              {label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
