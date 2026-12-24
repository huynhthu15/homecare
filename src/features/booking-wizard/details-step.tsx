import { useState } from 'react'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Field } from '@/components/ui/field'
import { formatCurrency } from '@/lib/format'
import { useAddresses } from '@/lib/queries'
import type { StepProps } from './step-props'

export function DetailsStep({ draft, catalogue, service, errors, update }: StepProps) {
  const repair = service?.domain === 'Repair'
  const { addOns } = catalogue.options
  const { rooms, urgencyLevels } = catalogue.repair

  const toggleAddOn = (id: string) =>
    update({ addOnIds: draft.addOnIds.includes(id) ? draft.addOnIds.filter((item) => item !== id) : [...draft.addOnIds, id] })

  return (
    <div className="space-y-6">
      {draft.deviceName && (
        <p className="rounded-control bg-primary-soft p-3 text-sm">Đặt lịch cho thiết bị <strong>{draft.deviceName}</strong>.</p>
      )}

      <AddressChoice address={draft.address} error={errors.address} onChange={(address) => update({ address, ownAddress: true })} />

      {repair && (
        <>
          <Field label="Khu vực cần sửa" error={errors.room}>
            {(control) => (
              <select {...control} value={draft.room} onChange={(event) => update({ room: event.target.value })}>
                <option value="">Chọn khu vực</option>
                {rooms.map((room) => <option key={room}>{room}</option>)}
              </select>
            )}
          </Field>
          <ChoiceGroup legend="Mức độ" className="grid gap-3 sm:grid-cols-3">
            {urgencyLevels.map((item) => (
              <Choice key={item.id} name="urgency" checked={draft.urgencyId === item.id} onChange={() => update({ urgencyId: item.id })} className="flex-col">
                <span className="font-semibold">{item.label}</span>
                <span className="text-muted">{item.minutes ? `Có mặt trong ${item.eta}` : 'Chọn ngày giờ tùy ý'}</span>
                <span className="mt-1 font-medium">{item.fee ? `+${formatCurrency(item.fee)}` : 'Không phụ phí'}</span>
              </Choice>
            ))}
          </ChoiceGroup>
        </>
      )}

      <Field label={repair ? 'Mô tả sự cố' : 'Ghi chú (không bắt buộc)'} error={errors.note}>
        {(control) => (
          <textarea
            {...control}
            className="control h-28 resize-y py-3"
            value={draft.note}
            maxLength={500}
            onChange={(event) => update({ note: event.target.value })}
            placeholder={repair ? 'Ví dụ: ổ cắm cạnh tủ lạnh bị chập' : 'Ví dụ: gọi trước 10 phút'}
          />
        )}
      </Field>

      {!repair && (
        <ChoiceGroup legend="Dịch vụ thêm" className="grid gap-3">
          {addOns.map((item) => (
            <Choice key={item.id} type="checkbox" name="add-on" checked={draft.addOnIds.includes(item.id)} onChange={() => toggleAddOn(item.id)} className="items-center justify-between gap-3">
              <span className="font-medium">{item.label}</span>
              <span className="shrink-0 font-semibold">+{formatCurrency(item.price)}</span>
            </Choice>
          ))}
        </ChoiceGroup>
      )}
    </div>
  )
}

/** Saved addresses first; typing is only needed for a new place. */
function AddressChoice({ address, error, onChange }: { address: string; error?: string; onChange: (address: string) => void }) {
  const saved = useAddresses().data ?? []
  const known = saved.some((item) => item.address === address)
  const [typing, setTyping] = useState(false)
  const showField = saved.length < 2 || typing || !known

  return (
    <div className="space-y-3">
      {saved.length > 1 && (
        <ChoiceGroup legend="Làm tại đâu?" className="grid gap-2 sm:grid-cols-2">
          {saved.map((item) => (
            <Choice key={item.id} name="address" checked={!typing && address === item.address} onChange={() => { setTyping(false); onChange(item.address) }} className="flex-col">
              <span className="font-semibold">{item.label}</span>
              <span className="text-muted">{item.address}</span>
            </Choice>
          ))}
          <Choice name="address" checked={showField} onChange={() => { setTyping(true); onChange('') }} className="items-center font-semibold">Địa chỉ khác</Choice>
        </ChoiceGroup>
      )}
      {showField && (
        <Field label="Địa chỉ" error={error}>
          {(control) => <textarea {...control} rows={2} maxLength={200} className="control h-auto resize-none py-3" value={address} onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))} autoComplete="street-address" />}
        </Field>
      )}
    </div>
  )
}
