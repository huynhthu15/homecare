import {
  BadgePercent, CalendarCheck, CalendarDays, ChartColumn, CircleHelp, ClipboardList, CreditCard, House, LayoutDashboard, MapPinHouse, MessageCircle,
  Refrigerator, Sparkles, UserRound, UsersRound, Wallet, Wrench, type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Shows how many messages are unread. */
  unread?: boolean
}

export const homeItem: NavItem = { to: '/', label: 'Trang chủ', icon: House }
export const servicesItem: NavItem = { to: '/services', label: 'Dịch vụ', icon: Sparkles }
export const techniciansItem: NavItem = { to: '/technicians', label: 'Kỹ thuật viên', icon: UsersRound }
export const bookingsItem: NavItem = { to: '/bookings', label: 'Lịch hẹn', icon: CalendarCheck }
export const messagesItem: NavItem = { to: '/messages', label: 'Tin nhắn', icon: MessageCircle, unread: true }
export const devicesItem: NavItem = { to: '/devices', label: 'Thiết bị', icon: Refrigerator }
export const maintenanceItem: NavItem = { to: '/maintenance', label: 'Bảo trì', icon: Wrench }
export const paymentsItem: NavItem = { to: '/payments', label: 'Thanh toán', icon: CreditCard }
export const offersItem: NavItem = { to: '/offers', label: 'Ưu đãi', icon: BadgePercent }
export const profileItem: NavItem = { to: '/profile', label: 'Tài khoản', icon: UserRound }
export const helpItem: NavItem = { to: '/help', label: 'Trợ giúp', icon: CircleHelp }

export const customerNav = [
  homeItem, servicesItem, bookingsItem, messagesItem, devicesItem, maintenanceItem, paymentsItem, offersItem, profileItem, helpItem,
]

/** Everything a customer can open, for the menu page and quick search. */
export const customerPages: NavItem[] = [
  servicesItem, techniciansItem, bookingsItem, { to: '/calendar', label: 'Lịch tháng', icon: CalendarDays }, messagesItem, devicesItem, maintenanceItem,
  paymentsItem, { to: '/spending', label: 'Chi tiêu', icon: ChartColumn }, offersItem, { to: '/addresses', label: 'Sổ địa chỉ', icon: MapPinHouse }, profileItem, helpItem,
]

export const publicNav = [servicesItem, techniciansItem, helpItem]

export const technicianNav: NavItem[] = [
  { to: '/tech', label: 'Công việc', icon: ClipboardList },
  { to: '/tech/schedule', label: 'Lịch', icon: CalendarDays },
  { to: '/tech/messages', label: 'Tin nhắn', icon: MessageCircle, unread: true },
  { to: '/tech/income', label: 'Thu nhập', icon: Wallet },
  { to: '/tech/profile', label: 'Hồ sơ', icon: UserRound },
]

export const adminNav: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/bookings', label: 'Lịch hẹn', icon: CalendarCheck },
  { to: '/admin/technicians', label: 'Kỹ thuật viên', icon: Wrench },
  { to: '/admin/customers', label: 'Khách hàng', icon: UsersRound },
  { to: '/admin/services', label: 'Dịch vụ', icon: Sparkles },
  { to: '/admin/vouchers', label: 'Ưu đãi', icon: BadgePercent },
]
