import clsx from 'clsx'
import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

const variants = {
  primary: 'bg-primary text-primary-ink hover:bg-primary/90',
  cta: 'bg-cta text-cta-ink hover:bg-cta-hover',
  secondary: 'border border-control bg-surface text-ink hover:bg-subtle',
  ghost: 'text-primary hover:bg-primary-soft',
  danger: 'border border-danger/50 bg-surface text-danger hover:bg-danger-soft',
}

export type ButtonVariant = keyof typeof variants

/** Shared by buttons and links that look like buttons. */
export const buttonClass = (variant: ButtonVariant = 'primary', className?: string) =>
  clsx(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors duration-200',
    'disabled:cursor-not-allowed disabled:opacity-55',
    variants[variant],
    className,
  )

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
}

export function Button({ variant, loading = false, disabled, className, children, type = 'button', ...props }: Props) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={buttonClass(variant, className)}
      {...props}
    >
      {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export const iconButtonClass =
  'relative inline-flex size-11 shrink-0 items-center justify-center rounded-control text-muted transition-colors duration-200 hover:bg-subtle hover:text-ink'
