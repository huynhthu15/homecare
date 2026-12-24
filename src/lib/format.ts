const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export const formatCurrency = (value: number) => currency.format(value || 0)

const zone = { timeZone: 'Asia/Ho_Chi_Minh' } as const

export const formatClock = (iso: string) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', ...zone })

export const formatDay = (iso: string) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', ...zone })

export const formatDateTime = (iso: string) => `${formatDay(iso)}, ${formatClock(iso)}`

/** One decimal with a Vietnamese comma: 4,9. */
export const formatRating = (value: number) => value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Lets "may lanh" match "Máy lạnh". */
export const foldText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()

export const matchesText = (haystack: string, needle: string) =>
  foldText(needle)
    .split(/\s+/)
    .every((word) => foldText(haystack).includes(word))

/** Keeps only the last four digits of a card number, whatever the customer typed. */
export const maskCard = (value: string) => {
  const digits = value.replace(/\D/g, '')
  return digits.length > 4 ? `**** ${digits.slice(-4)}` : value.trim()
}

export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return ((words.at(-2)?.[0] ?? '') + (words.at(-1)?.[0] ?? '')).toUpperCase() || 'HC'
}

export const domainLabel = (domain: string) =>
  ({ Cleaning: 'Vệ sinh', Repair: 'Sửa chữa', Appliance: 'Bảo trì thiết bị' })[domain] ?? domain
