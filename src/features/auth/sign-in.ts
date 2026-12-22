import { api } from '@/lib/api'
import { setSession } from '@/lib/session'

interface CustomerAuth {
  token: string
  user: { id: string; name: string; email: string }
}

interface TechnicianAuth {
  token: string
  technician: { id: string; name: string; email: string }
}

const startCustomerSession = ({ token, user }: CustomerAuth) =>
  setSession({ role: 'customer', token, id: user.id, name: user.name, email: user.email })

/** Customers sign in with an email address, technicians with a staff code. */
export async function signIn(identifier: string, password: string) {
  const name = identifier.trim()
  if (name.includes('@')) {
    startCustomerSession(await api<CustomerAuth>('/auth/login', { method: 'POST', body: { email: name, password } }))
    return
  }
  const { token, technician } = await api<TechnicianAuth>('/technician/login', { method: 'POST', body: { code: name, password } })
  setSession({ role: 'technician', token, id: technician.id, name: technician.name, email: technician.email })
}

export async function register(body: { name: string; email: string; password: string }) {
  startCustomerSession(await api<CustomerAuth>('/auth/register', { method: 'POST', body }))
}
