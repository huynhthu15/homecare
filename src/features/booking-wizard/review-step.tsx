import { PriceLines } from '@/components/price-lines'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { findVoucher, paymentFeeNote, quoteBooking } from '@/lib/pricing'
import { relativeDay } from '@/lib/schedule'
import type { StepProps } from './step-props'

export function ReviewStep({ draft, catalogue, service, update, onEdit }: StepProps & { onEdit: (step: number) => void }) {
  if (!service) return null
  const technician = catalogue.technicians.find((item) => item.id === draft.technicianId)
  const urgency = catalogue.repair.urgencyLevels.find((item) => item.id === draft.urgencyId)
  const voucherKnown = Boolean(findVoucher(catalogue.options, draft.voucher))
  const rows = [
    { label: 'Dịch vụ', value: service.title, step: 0 },
    { label: 'Địa chỉ', value: draft.address, step: 1 },
    ...(draft.note ? [{ label: 'Ghi chú', value: draft.note, step: 1 }] : []),
    { label: 'Thời gian', value: `${relativeDay(draft.date)}, ${draft.time}`, step: 2 },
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
      <Field
        label="Mã ưu đãi (không bắt buộc)"
        hint={voucherKnown ? 'Đã áp dụng ưu đãi.' : undefined}
        error={draft.voucher.trim() && !voucherKnown ? 'Mã này không dùng được.' : undefined}
        className="sm:max-w-xs"
      >
        {(control) => <input {...control} className="control uppercase" value={draft.voucher} onChange={(event) => update({ voucher: event.target.value })} autoComplete="off" />}
      </Field>
      <div className="lg:hidden">
        <PriceLines quote={quoteBooking({ service, options: catalogue.options, repair: catalogue.repair, urgency, addOnIds: draft.addOnIds, voucher: draft.voucher })} />
      </div>
      <p className="text-sm text-muted">{paymentFeeNote(catalogue.options.paymentProtectionRate)}</p>
    </div>
  )
}
