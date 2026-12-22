import type { BookingOptions, RepairOptions, Service, Urgency } from './types'

export interface PriceLine {
  label: string
  amount: number
}

export interface Quote {
  lines: PriceLine[]
  total: number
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

function serviceLines({ service, options, repair, urgency, addOnIds }: QuoteInput): PriceLine[] {
  const base = { label: service.title, amount: service.price }

  if (service.domain === 'Repair') {
    const lines = [base, { label: 'Phí chẩn đoán', amount: repair.diagnosticFee }]
    if (urgency?.fee) lines.push({ label: `Mức độ ${urgency.label.toLowerCase()}`, amount: urgency.fee })
    const subtotal = lines.reduce((sum, line) => sum + line.amount, 0)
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
  const voucher = findVoucher(input.options, input.voucher)
  const discount = Math.min(voucher?.discount ?? 0, subtotal)
  if (voucher) lines.push({ label: `Ưu đãi ${voucher.code}`, amount: -discount })
  return { lines, total: subtotal - discount }
}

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
