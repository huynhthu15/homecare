import { PriceLines } from '@/components/price-lines'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { formatCurrency } from '@/lib/format'
import { paymentFeeNote, voucherProblem, type Quote } from '@/lib/pricing'
import { relativeDay } from '@/lib/schedule'
import { slotOf, urgencyOf } from './draft'
import type { StepProps } from './step-props'

export function ReviewStep({ draft, catalogue, service, quote, update, onEdit }: StepProps & { quote: Quote; onEdit: (step: number) => void }) {
  if (!service) return null
  const technician = catalogue.technicians.find((item) => item.id === draft.technicianId)
  const urgency = urgencyOf(draft, service, catalogue)
  const slot = slotOf(draft, service, catalogue)
  const extras = catalogue.options.addOns.filter((item) => draft.addOnIds.includes(item.id)).map((item) => item.label)
  const applied = Boolean(draft.voucher.trim()) && !quote.voucherError
  const usable = catalogue.options.vouchers.filter((item) => !voucherProblem(item, service, quote.lines.reduce((sum, line) => sum + Math.max(line.amount, 0), 0)))
  const rows = [
    { label: 'Dịch vụ', value: service.title, step: 0 },
    ...(draft.deviceName ? [{ label: 'Thiết bị', value: draft.deviceName, step: 1 }] : []),
    { label: 'Địa chỉ', value: draft.address, step: 1 },
    ...(service.domain === 'Repair' ? [{ label: 'Khu vực', value: draft.room, step: 1 }] : []),
    ...(urgency?.fee ? [{ label: 'Mức độ', value: `${urgency.label}, có mặt trong ${urgency.eta}`, step: 1 }] : []),
    ...(service.domain !== 'Repair' && extras.length > 0 ? [{ label: 'Dịch vụ thêm', value: extras.join(', '), step: 1 }] : []),
    ...(draft.note ? [{ label: 'Ghi chú', value: draft.note, step: 1 }] : []),
    { label: 'Thời gian', value: slot ? `${relativeDay(slot.date)}, ${urgency?.minutes ? 'trước ' : ''}${slot.time}` : '', step: 2 },
    { label: 'Kỹ thuật viên', value: technician?.name ?? '', step: 2 },
  ]

  return (
    <div className="space-y-6">
      <dl className="divide-y divide-line">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <dt className="text-sm text-muted">{row.label}</dt>
              <dd className="break-words font-medium">{row.value}</dd>
            </div>
            <Button variant="ghost" onClick={() => onEdit(row.step)} aria-label={`Sửa ${row.label.toLowerCase()}`}>Sửa</Button>
          </div>
        ))}
      </dl>

      <div>
        <Field
          label="Mã ưu đãi (không bắt buộc)"
          hint={applied ? 'Đã áp dụng ưu đãi.' : undefined}
          error={quote.voucherError}
          className="sm:max-w-xs"
        >
          {(control) => <input {...control} className="control uppercase" value={draft.voucher} maxLength={16} onChange={(event) => update({ voucher: event.target.value })} autoComplete="off" />}
        </Field>
        {!applied && usable.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {usable.map((item) => (
              <Button key={item.code} variant="secondary" onClick={() => update({ voucher: item.code })}>{item.code}: giảm {formatCurrency(item.discount)}</Button>
            ))}
          </div>
        )}
      </div>
      <div className="lg:hidden"><PriceLines quote={quote} /></div>
      <p className="text-sm text-muted">{paymentFeeNote(catalogue.options.paymentProtectionRate)}</p>
    </div>
  )
}
