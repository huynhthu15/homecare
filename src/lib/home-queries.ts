import { api } from './api'
import { useSend } from './queries'
import type { Address, Device, PaymentMethod, Profile, Reminder } from './types'

const at = (path: string, id: string) => `${path}/${encodeURIComponent(id)}`
const save = <T,>(path: string, { id, ...body }: Partial<T> & { id?: string }) =>
  api<T>(id ? at(path, id) : path, { method: id ? 'PUT' : 'POST', body })
const remove = (path: string) => (id: string) => api(at(path, id), { method: 'DELETE' })

export const useSaveDevice = () => useSend((device: Partial<Device>) => save<Device>('/devices', device), ['/devices', '/reminders'])
export const useRemoveDevice = () => useSend(remove('/devices'), ['/devices', '/reminders', '/alerts'])

export const useCreateReminder = () => useSend((reminder: Partial<Reminder>) => save<Reminder>('/reminders', reminder), ['/reminders'])
export const useRemoveReminder = () => useSend(remove('/reminders'), ['/reminders'])
export const useCompleteReminder = () =>
  useSend((id: string) => api<Reminder>(at('/reminders', id), { method: 'PUT', body: { status: 'done' } }), ['/reminders'])
export const usePostponeReminder = () =>
  useSend(({ id, dueDate }: Pick<Reminder, 'id' | 'dueDate'>) => api<Reminder>(at('/reminders', id), { method: 'PUT', body: { dueDate } }), ['/reminders'])

export const useSaveAddress = () => useSend((address: Partial<Address>) => save<Address>('/addresses', address), ['/addresses', '/profile'])
export const useRemoveAddress = () => useSend(remove('/addresses'), ['/addresses', '/profile'])

export const useSaveProfile = () =>
  useSend((body: Pick<Profile, 'name' | 'phone'>) => api<Profile>('/profile', { method: 'PUT', body }), ['/profile'])

/** An empty account forgets the saved one. */
export const useSavePaymentMethod = () =>
  useSend(({ id, accountValue }: Pick<PaymentMethod, 'id' | 'accountValue'>) =>
    api<PaymentMethod>(at('/payment-methods', id), { method: 'PUT', body: { accountValue } }), ['/payment-methods'])

export const useChangePassword = () =>
  useSend((body: { current: string; next: string }) => api('/auth/password', { method: 'PUT', body }), [])
