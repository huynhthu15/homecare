import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Field } from '@/components/ui/field'
import { healthTone } from '@/components/ui/health-ring'
import { errorMessage } from '@/lib/api'
import { useSaveDevice } from '@/lib/home-queries'
import type { Device } from '@/lib/types'

const otherType = 'Thiết bị khác'
const types = ['Máy lạnh', 'Tủ lạnh', 'Máy giặt', 'Quạt', 'Máy lọc nước', 'Bếp', otherType]

const conditions = [
  { tone: 'success', label: 'Hoạt động tốt', health: 90 },
  { tone: 'warning', label: 'Cần bảo trì', health: 70 },
  { tone: 'danger', label: 'Đang có lỗi', health: 45 },
] as const

export function DeviceForm({ device, onDone }: { device?: Device; onDone: () => void }) {
  const save = useSaveDevice()
  const [form, setForm] = useState({
    name: device?.name ?? '',
    type: device ? device.type || otherType : types[0]!,
    room: device?.room ?? '',
    brand: device?.brand ?? '',
  })
  const originalTone = device ? healthTone(device.health) : 'success'
  const [tone, setTone] = useState<string>(originalTone)

  const submit = () => {
    const condition = conditions.find((item) => item.tone === tone)!
    // An unchanged condition keeps the more precise reading already stored.
    const reading = device && tone === originalTone
      ? { health: device.health, status: device.status }
      : { health: condition.health, status: condition.label }

    save.mutate({ id: device?.id, ...form, ...reading }, {
      onSuccess: (saved) => {
        toast.success(`Đã lưu ${saved.name}`)
        onDone()
      },
      onError: (error) => toast.error(errorMessage(error)),
    })
  }

  return (
    <form
      className="space-y-5 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <Field label="Tên thiết bị">
        {(control) => <input {...control} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ví dụ: Máy lạnh phòng ngủ" maxLength={60} required />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Loại">
          {(control) => (
            <select {...control} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
              {[...new Set([...types, form.type])].map((item) => <option key={item}>{item}</option>)}
            </select>
          )}
        </Field>
        <Field label="Thương hiệu">
          {(control) => <input {...control} value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} maxLength={40} required />}
        </Field>
      </div>
      <Field label="Phòng">
        {(control) => <input {...control} value={form.room} onChange={(event) => setForm({ ...form, room: event.target.value })} maxLength={40} required />}
      </Field>
      <ChoiceGroup legend="Tình trạng" className="grid gap-2 sm:grid-cols-3">
        {conditions.map((item) => (
          <Choice key={item.tone} name="condition" checked={tone === item.tone} onChange={() => setTone(item.tone)} className="items-center justify-center text-center font-medium">
            {item.label}
          </Choice>
        ))}
      </ChoiceGroup>
      <Button type="submit" loading={save.isPending} className="w-full">Lưu thiết bị</Button>
    </form>
  )
}
