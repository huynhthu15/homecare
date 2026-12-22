import clsx from 'clsx'
import { useId, type ReactNode } from 'react'

interface ControlProps {
  id: string
  className: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface Props {
  label: string
  hint?: string
  error?: string
  className?: string
  children: (control: ControlProps) => ReactNode
}

/** Connects a control to its label, hint and error message. */
export function Field({ label, hint, error, className, children }: Props) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        className: 'control',
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p id={messageId} role={error ? 'alert' : undefined} className={clsx('mt-1.5 text-sm', error ? 'text-danger' : 'text-muted')}>
          {message}
        </p>
      )}
    </div>
  )
}
