import { CalendarCheck, CreditCard, House, Refrigerator, UserRound, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const homeItem: NavItem = { to: '/', label: 'Trang chủ', icon: House }
export const bookingsItem: NavItem = { to: '/bookings', label: 'Lịch hẹn', icon: CalendarCheck }
export const devicesItem: NavItem = { to: '/devices', label: 'Thiết bị', icon: Refrigerator }
export const paymentsItem: NavItem = { to: '/payments', label: 'Thanh toán', icon: CreditCard }
export const profileItem: NavItem = { to: '/profile', label: 'Tài khoản', icon: UserRound }

export const customerNav = [homeItem, bookingsItem, devicesItem, paymentsItem, profileItem]
