import clsx from 'clsx'
import { initials } from '@/lib/format'

export const Avatar = ({ name, className }: { name: string; className?: string }) => (
  <span
    aria-hidden
    className={clsx(
      'flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary',
      className,
    )}
  >
    {initials(name)}
  </span>
)
