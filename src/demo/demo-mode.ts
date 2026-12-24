import { signIn } from '@/features/auth/sign-in'
import type { Session } from '@/lib/session'

/** True only in `vite --mode demo` builds; everything behind it is dropped from normal builds. */
export const isDemo = import.meta.env.MODE === 'demo'

export const demoRoles: { role: Session['role']; label: string; account: string }[] = [
  { role: 'customer', label: 'Khách hàng', account: 'khang.nguyen@example.com' },
  { role: 'technician', label: 'Kỹ thuật viên', account: 'TECH-088' },
  { role: 'admin', label: 'Quản trị', account: 'admin@homecare.test' },
]

/** The role switch signs in with the sample password, so the sample accounts keep it. */
export const keepsPassword = (session: Session | null) =>
  isDemo && Boolean(session) && (session!.role !== 'customer' || demoRoles.some((item) => item.account === session!.email))

export const enterDemo = (account: string) => signIn(account, '123456')
