import clsx from 'clsx'
import { RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { homeOf } from '@/app/areas'
import { router } from '@/app/router'
import { errorMessage } from '@/lib/api'
import { useSession } from '@/lib/session'
import { useSingleMutation } from '@/lib/use-single-mutation'
import { demoRoles, enterDemo } from './demo-mode'

async function startOver() {
  const { resetDemo } = await import('./demo-store')
  await resetDemo()
  location.reload()
}

/** Lets a visitor see both sides of the same visit without signing out. */
export function DemoBar() {
  const session = useSession()
  const onError = (error: unknown) => toast.error(errorMessage(error))
  const enter = useSingleMutation({ mutationFn: enterDemo })
  const reset = useSingleMutation({ mutationFn: startOver })

  if (!session) return null

  return (
    <aside aria-label="Bản demo" className="flex items-center justify-center gap-2 border-b border-line bg-subtle px-3 py-1 text-sm text-ink print:hidden">
      <span className="hidden text-muted sm:inline">Bản demo, đang xem với vai</span>
      <div role="group" aria-label="Vai đang xem" className="flex gap-1">
        {demoRoles.map(({ role, label, account }) => (
          <button
            key={role}
            type="button"
            aria-pressed={session.role === role}
            disabled={enter.isPending}
            onClick={() => session.role !== role && enter.mutate(account, { onSuccess: () => void router.navigate(homeOf(role), { replace: true }), onError })}
            className={clsx(
              'min-h-11 rounded-control px-3 font-semibold transition-colors duration-200',
              session.role === role ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={reset.isPending}
        onClick={() => reset.mutate(undefined, { onError })}
        className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 text-muted transition-colors duration-200 hover:text-ink"
        aria-label="Làm mới dữ liệu"
      >
        <RotateCcw size={16} aria-hidden />
        <span className="hidden sm:inline">Làm mới dữ liệu</span>
      </button>
    </aside>
  )
}
