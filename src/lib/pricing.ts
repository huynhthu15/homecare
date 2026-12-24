import { domainLabel, formatCurrency } from './format'
import { dateKey } from './schedule'
import type { BookingOptions, RepairOptions, Service, Urgency, Voucher } from './types'

export interface PriceLine {
  label: string
  amount: number
}

export interface Quote {
  lines: PriceLine[]
  total: number
  /** Why the voucher typed in was not applied. */
  voucherError?: string
}

interface QuoteInput {
  service: Service
  options: BookingOptions
  repair: RepairOptions
  urgency?: Urgency
  addOnIds: string[]
  voucher: string
}

export const findVoucher = (options: BookingOptions, code: string) =>
  options.vouchers.find((item) => item.code === code.trim().toUpperCase())

/** Why a voucher does not apply, or undefined when it does. */
export function voucherProblem(voucher: Voucher, service: Service, subtotal: number, today = dateKey()) {
  if (voucher.expiresAt < today) return 'Mã này đã hết hạn.'
  if (voucher.domain && voucher.domain !== service.domain) return `Mã này chỉ dùng cho dịch vụ ${domainLabel(voucher.domain).toLowerCase()}.`
  if (subtotal < voucher.minAmount) return `Mã này dùng cho lịch hẹn từ ${formatCurrency(voucher.minAmount)}.`
  return undefined
}

function serviceLines({ service, options, repair, urgency, addOnIds }: QuoteInput): PriceLine[] {
  const base = { label: service.title, amount: service.price }

  if (service.domain === 'Repair') {
    const lines = [base, { label: 'Phí chẩn đoán', amount: repair.diagnosticFee }]
    // Counted before the urgency fee, so choosing it adds exactly the amount shown.
    const subtotal = lines.reduce((sum, line) => sum + line.amount, 0)
    if (urgency?.fee) lines.push({ label: `Mức độ ${urgency.label.toLowerCase()}`, amount: urgency.fee })
    return [
      ...lines,
      { label: `Bảo hành ${repair.warrantyDurationDays} ngày`, amount: Math.round(subtotal * repair.warrantyRate) },
    ]
  }

  const platformFee = service.domain === 'Cleaning' ? options.cleaningPlatformFee : options.bookingPlatformFee
  return [
    base,
    ...options.addOns
      .filter((item) => addOnIds.includes(item.id))
      .map((item) => ({ label: item.label, amount: item.price })),
    { label: 'Phí nền tảng', amount: platformFee },
  ]
}

export function quoteBooking(input: QuoteInput): Quote {
  const lines = serviceLines(input)
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0)
  if (!input.voucher.trim()) return { lines, total: subtotal }

  const voucher = findVoucher(input.options, input.voucher)
  const voucherError = voucher ? voucherProblem(voucher, input.service, subtotal) : 'Mã này không dùng được.'
  if (!voucher || voucherError) return { lines, total: subtotal, voucherError }
  const discount = Math.min(voucher.discount, subtotal)
  return { lines: [...lines, { label: `Ưu đãi ${voucher.code}`, amount: -discount }], total: subtotal - discount }
}

/** The total of the plainest booking, fees included, so a "from" price is one a customer can really pay. */
export const startingPrice = (service: Service, options: BookingOptions, repair: RepairOptions) =>
  quoteBooking({ service, options, repair, addOnIds: [], voucher: '' }).total

/** Said wherever an amount is shown before checkout, which adds these. */
export const paymentFeeNote = (protectionRate: number) =>
  `Khi thanh toán có thêm phí bảo vệ giao dịch ${(protectionRate * 100).toLocaleString('vi-VN')}% và phí cổng thanh toán, nếu có.`

/** The booking amount already includes any voucher, so it is not discounted again here. */
export function quotePayment(amount: number, gatewayFee: number, protectionRate: number): Quote {
  const protection = Math.round(amount * protectionRate)
  return {
    lines: [
      { label: 'Tiền dịch vụ', amount },
      { label: 'Phí cổng thanh toán', amount: gatewayFee },
      { label: 'Phí bảo vệ giao dịch', amount: protection },
    ],
    total: amount + gatewayFee + protection,
  }
}
