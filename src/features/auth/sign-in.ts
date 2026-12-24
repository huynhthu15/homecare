import { api } from '@/lib/api'
import { setSession, type Session } from '@/lib/session'

interface UserAuth {
  token: string
  user: { id: string; name: string; email: string; role: Session['role'] }
}

interface TechnicianAuth {
  token: string
  technician: { id: string; name: string; email: string }
}

const startUserSession = ({ token, user }: UserAuth) =>
  setSession({ role: user.role, token, id: user.id, name: user.name, email: user.email })

/** Customers and administrators sign in with an email address, technicians with a staff code. */
export async function signIn(identifier: string, password: string) {
  const name = identifier.trim()
  if (name.includes('@')) {
    startUserSession(await api<UserAuth>('/auth/login', { method: 'POST', body: { email: name, password } }))
    return
  }
  const { token, technician } = await api<TechnicianAuth>('/technician/login', { method: 'POST', body: { code: name, password } })
  setSession({ role: 'technician', token, id: technician.id, name: technician.name, email: technician.email })
}

export async function register(body: { name: string; email: string; password: string }) {
  startUserSession(await api<UserAuth>('/auth/register', { method: 'POST', body }))
}
