import clsx from 'clsx'
import type { ReactNode } from 'react'

interface Props {
  type?: 'radio' | 'checkbox'
  name: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
  className?: string
  children: ReactNode
}

/** A card or chip backed by a real radio or checkbox, so arrow keys and screen readers work. */
export function Choice({ type = 'radio', name, checked, disabled, onChange, className, children }: Props) {
  return (
    <label
      className={clsx(
        'relative flex min-h-11 rounded-control border p-3 text-sm transition-colors duration-200',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
        disabled && 'cursor-not-allowed border-line bg-subtle text-muted',
        !disabled && checked && 'border-primary bg-primary-soft ring-1 ring-primary',
        !disabled && !checked && 'border-control/60 bg-surface hover:border-primary',
        className,
      )}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="absolute inset-0 size-full cursor-[inherit] opacity-0"
      />
      {children}
    </label>
  )
}

export function ChoiceGroup({ legend, className, children }: { legend: string; className?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className={className}>{children}</div>
    </fieldset>
  )
}
