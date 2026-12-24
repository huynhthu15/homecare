import type { Session } from '@/lib/session'

type Role = Session['role']

const homes: Record<Role, string> = { customer: '/', technician: '/tech', admin: '/admin' }
export const homeOf = (role: Role) => homes[role]

/** Which role a page belongs to. "/technicians" is a public page, not part of "/tech". */
export const areaOf = (path: string): Role =>
  /^\/tech(\/|$|\?)/.test(path) ? 'technician' : /^\/admin(\/|$|\?)/.test(path) ? 'admin' : 'customer'
